<?php
declare(strict_types=1);

/**
 * Threeebs Docs
 * Markdown-first documentation portal.
 * Content roots are intentionally allowlisted: docs/, usuarios/, threeebs-codes/.
 */

const DOC_CATEGORIES = [
    'usuarios' => ['label' => 'Usuários', 'description' => 'Guias para utilizar os serviços e recursos Threeebs.', 'icon' => 'users'],
    'threeebs-codes' => ['label' => 'Threeebs Codes', 'description' => 'Documentação técnica para desenvolvimento e integração.', 'icon' => 'code-2'],
    'docs' => ['label' => 'Sobre a Threeebs', 'description' => 'Conheça a Threeebs, seus produtos e princípios.', 'icon' => 'book-open'],
];

function jsonResponse(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, max-age=0');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}


function textLength(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

function textLower(string $value): string
{
    return function_exists('mb_strtolower') ? mb_strtolower($value, 'UTF-8') : strtolower($value);
}

function textPosition(string $haystack, string $needle): int|false
{
    return function_exists('mb_stripos')
        ? mb_stripos($haystack, $needle, 0, 'UTF-8')
        : stripos($haystack, $needle);
}

function textSlice(string $value, int $start, ?int $length = null): string
{
    if (function_exists('mb_substr')) {
        return mb_substr($value, $start, $length, 'UTF-8');
    }
    return $length === null ? substr($value, $start) : substr($value, $start, $length);
}

function contentRoot(): string
{
    return __DIR__;
}

function markdownFiles(string $category): array
{
    if (!array_key_exists($category, DOC_CATEGORIES)) {
        return [];
    }

    $base = realpath(contentRoot() . DIRECTORY_SEPARATOR . $category);
    if ($base === false || !is_dir($base)) {
        return [];
    }

    $files = [];
    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($base, FilesystemIterator::SKIP_DOTS)
    );

    foreach ($iterator as $file) {
        if (!$file->isFile() || strtolower($file->getExtension()) !== 'md') {
            continue;
        }

        $path = $file->getRealPath();
        if ($path === false || !str_starts_with($path, $base . DIRECTORY_SEPARATOR)) {
            continue;
        }

        $relative = str_replace(DIRECTORY_SEPARATOR, '/', substr($path, strlen($base) + 1));
        if (str_starts_with($relative, '.') || preg_match('~(^|/)_(drafts|private)(/|$)~i', $relative)) {
            continue;
        }

        $files[] = ['path' => $path, 'relative' => $relative];
    }

    usort($files, static fn(array $a, array $b): int => strnatcasecmp($a['relative'], $b['relative']));
    return $files;
}

function markdownMeta(string $markdown, string $fallback): array
{
    $meta = [];
    if (preg_match('/\A---\s*\R(.*?)\R---\s*\R/s', $markdown, $matches)) {
        foreach (preg_split('/\R/', $matches[1]) as $line) {
            if (preg_match('/^([a-zA-Z_-]+):\s*(.*?)\s*$/', $line, $pair)) {
                $meta[strtolower($pair[1])] = trim($pair[2], " \"'");
            }
        }
        $markdown = substr($markdown, strlen($matches[0]));
    }

    $title = $meta['title'] ?? '';
    if ($title === '' && preg_match('/^#\s+(.+)$/m', $markdown, $heading)) {
        $title = trim($heading[1]);
    }
    if ($title === '') {
        $title = ucwords(str_replace(['-', '_'], ' ', pathinfo($fallback, PATHINFO_FILENAME)));
        $title = preg_replace('/^\d+\s*/', '', $title) ?: $title;
    }

    $description = $meta['description'] ?? $meta['summary'] ?? '';
    if ($description === '') {
        $plain = trim(preg_replace('/\s+/', ' ', strip_tags($markdown)) ?? '');
        $description = textSlice($plain, 0, 180);
    }

    return [
        'title' => $title,
        'description' => $description,
        'order' => isset($meta['order']) && is_numeric($meta['order']) ? (int)$meta['order'] : null,
        'markdown' => $markdown,
    ];
}

function allDocuments(bool $withContent = false): array
{
    $documents = [];
    foreach (DOC_CATEGORIES as $category => $details) {
        foreach (markdownFiles($category) as $file) {
            $markdown = file_get_contents($file['path']);
            if ($markdown === false) {
                continue;
            }

            $meta = markdownMeta($markdown, $file['relative']);
            $slug = $category . '/' . preg_replace('/\.md$/i', '', $file['relative']);
            $entry = [
                'slug' => $slug,
                'category' => $category,
                'categoryLabel' => $details['label'],
                'title' => $meta['title'],
                'description' => $meta['description'],
                'path' => $file['relative'],
                'order' => $meta['order'],
            ];
            if ($withContent) {
                $entry['content'] = $meta['markdown'];
            }
            $documents[] = $entry;
        }
    }

    usort($documents, static function (array $a, array $b): int {
        $categoryOrder = array_flip(array_keys(DOC_CATEGORIES));
        $byCategory = ($categoryOrder[$a['category']] ?? 99) <=> ($categoryOrder[$b['category']] ?? 99);
        if ($byCategory !== 0) {
            return $byCategory;
        }
        $orderA = $a['order'] ?? PHP_INT_MAX;
        $orderB = $b['order'] ?? PHP_INT_MAX;
        if ($orderA !== $orderB) {
            return $orderA <=> $orderB;
        }
        return strnatcasecmp($a['path'], $b['path']);
    });

    return $documents;
}

function findDocument(string $slug): ?array
{
    $slug = trim(str_replace('\\', '/', $slug), '/');
    if ($slug === '' || str_contains($slug, '..')) {
        return null;
    }

    $parts = explode('/', $slug, 2);
    $category = $parts[0] ?? '';
    $relative = $parts[1] ?? '';
    if (!array_key_exists($category, DOC_CATEGORIES) || $relative === '') {
        return null;
    }

    $candidate = contentRoot() . DIRECTORY_SEPARATOR . $category . DIRECTORY_SEPARATOR
        . str_replace('/', DIRECTORY_SEPARATOR, $relative) . '.md';
    $real = realpath($candidate);
    $base = realpath(contentRoot() . DIRECTORY_SEPARATOR . $category);

    if ($real === false || $base === false || !str_starts_with($real, $base . DIRECTORY_SEPARATOR) || !is_file($real)) {
        return null;
    }

    $markdown = file_get_contents($real);
    if ($markdown === false) {
        return null;
    }

    $meta = markdownMeta($markdown, $relative . '.md');
    return [
        'slug' => $slug,
        'category' => $category,
        'categoryLabel' => DOC_CATEGORIES[$category]['label'],
        'title' => $meta['title'],
        'description' => $meta['description'],
        'content' => $meta['markdown'],
        'path' => $relative . '.md',
        'updatedAt' => date(DATE_ATOM, filemtime($real) ?: time()),
    ];
}

$api = $_GET['api'] ?? '';
if ($api !== '') {
    if ($api === 'nav') {
        $documents = allDocuments();
        jsonResponse([
            'brand' => 'Threeebs Docs',
            'categories' => DOC_CATEGORIES,
            'documents' => $documents,
        ]);
    }

    if ($api === 'doc') {
        $document = findDocument((string)($_GET['slug'] ?? ''));
        if ($document === null) {
            jsonResponse(['error' => 'Documento não encontrado.'], 404);
        }
        jsonResponse($document);
    }

    if ($api === 'search') {
        $query = trim((string)($_GET['q'] ?? ''));
        if (textLength($query) < 2) {
            jsonResponse(['query' => $query, 'results' => []]);
        }

        $needle = textLower($query);
        $results = [];
        foreach (allDocuments(true) as $document) {
            $text = strip_tags($document['content']);
            $position = textPosition($text, $query);
            if ($position === false && textPosition($document['title'], $query) === false) {
                continue;
            }
            $start = max(0, ($position === false ? 0 : $position) - 90);
            $snippet = textSlice($text, $start, 220);
            $results[] = [
                'slug' => $document['slug'],
                'title' => $document['title'],
                'category' => $document['categoryLabel'],
                'snippet' => trim($snippet),
            ];
            if (count($results) >= 30) {
                break;
            }
        }
        jsonResponse(['query' => $query, 'results' => $results]);
    }

    jsonResponse(['error' => 'Endpoint não encontrado.'], 404);
}
?><!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101713">
  <meta name="description" content="Documentação oficial da Threeebs: guias para usuários, produtos e documentação técnica Threeebs Codes.">
  <title>Threeebs Docs — Conhecimento que conecta</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Anton&family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/docs.css?v=20261220-sidebar-accordion">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/highlight.js@11.11.1/styles/github-dark.min.css">
</head>
<body>
  <div class="app-shell">
    <header class="topbar">
      <a class="brand" href="./" aria-label="Threeebs Docs — início">
        <span class="brand-mark">:3</span>
        <span class="brand-name">threeebs<span>docs</span></span>
      </a>
      <div class="topbar-search" role="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>
        <input id="global-search" type="search" placeholder="Pesquisar na documentação..." autocomplete="off" aria-label="Pesquisar em toda a documentação">
        <kbd>Ctrl K</kbd>
        <div id="search-results" class="search-results" hidden></div>
      </div>
      <div class="topbar-actions">
        <a class="top-link" href="https://3eb.site/" target="_blank" rel="noopener">threeebs.site <span aria-hidden="true">↗</span></a>
        <button id="theme-toggle" class="icon-button" type="button" aria-label="Alternar tema" title="Alternar tema">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>
        </button>
        <button id="mobile-menu" class="icon-button mobile-menu" type="button" aria-label="Abrir navegação" aria-expanded="false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>
        </button>
      </div>
    </header>

    <div class="workspace">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-inner">
          <div class="sidebar-heading">EXPLORAR</div>
          <nav id="sidebar-nav" aria-label="Navegação da documentação">
            <div class="nav-loading">Carregando documentação…</div>
          </nav>
          <div class="sidebar-footer">
            <span class="status-dot"></span>
            <span>Documentação em evolução</span>
          </div>
        </div>
      </aside>

      <main class="main-content" id="main-content">
        <div class="content-loading"><span class="loader"></span><span>Preparando a documentação…</span></div>
      </main>

      <aside class="toc-sidebar" id="toc-sidebar" aria-label="Nesta página">
        <div class="toc-title">NESTA PÁGINA</div>
        <nav id="toc-nav"></nav>
      </aside>
    </div>

    <footer class="site-footer">
      <span><strong>:3 Threeebs</strong> — Conhecimento que conecta.</span>
      <span>Feito para evoluir junto com seus projetos.</span>
    </footer>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/marked@15.0.7/marked.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/dompurify@3.2.6/dist/purify.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js"></script>
  <script src="assets/docs.js?v=20261220-sidebar-accordion" defer></script>
</body>
</html>
