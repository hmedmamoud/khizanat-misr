import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const app = express();
const PORT = process.env.PORT || 3456;

const bookPathsFile = path.join(__dirname, 'book-paths.json');
const booksDataFile = path.join(projectRoot, 'src', 'data', 'books.json');

function loadBookPaths() {
  if (!fs.existsSync(bookPathsFile)) return {};
  return JSON.parse(fs.readFileSync(bookPathsFile, 'utf-8'));
}

function loadBooksData() {
  if (!fs.existsSync(booksDataFile)) return [];
  return JSON.parse(fs.readFileSync(booksDataFile, 'utf-8'));
}

// Serve static covers and built frontend
app.use('/covers', express.static(path.join(projectRoot, 'public', 'covers'), {
  maxAge: '7d',
}));

app.get('/api/books', (_req, res) => {
  res.json(loadBooksData());
});

// Local mirror of Vercel /api/download?id=...
app.get('/api/download', (req, res) => {
  const bookId = String(req.query.id || '').trim();
  if (!bookId) return res.status(400).send('Missing id');
  res.redirect(`/api/pdf/${encodeURIComponent(bookId)}?download=1`);
});

// Stream real PDF safely by allowlisted book ID with HTTP Range support
app.get('/api/pdf/:id', (req, res) => {
  const paths = loadBookPaths();
  const bookId = req.params.id;
  const filePath = paths[bookId];

  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'الملف غير موجود' });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const download = req.query.download === '1';
  const safeName = encodeURIComponent(path.basename(filePath));

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader(
    'Content-Disposition',
    `${download ? 'attachment' : 'inline'}; filename*=UTF-8''${safeName}`
  );

  const range = req.headers.range;
  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 2 * 1024 * 1024 - 1, fileSize - 1);

    if (isNaN(start) || isNaN(end) || start >= fileSize || end >= fileSize || start > end) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
      return res.end();
    }

    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', chunkSize);
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.setHeader('Content-Length', fileSize);
    fs.createReadStream(filePath).pipe(res);
  }
});

// Serve built production React bundle
const distDir = path.join(projectRoot, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Egyptology Library MVP running at http://localhost:${PORT}`);
});
