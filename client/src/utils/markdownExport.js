function escapeMarkdown(value) {
  return String(value ?? '').replace(/[\\`*_{}[\]<>|]/g, '\\$&')
}

function formatDate(value) {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Not recorded' : date.toISOString()
}

function markdownTable(rows, headers) {
  if (rows.length === 0) return '_None recorded._\n'
  const headerRow = `| ${headers.join(' | ')} |`
  const separator = `| ${headers.map(() => '---').join(' | ')} |`
  return [
    headerRow,
    separator,
    ...rows.map((row) => `| ${row.map(escapeMarkdown).join(' | ')} |`),
  ].join('\n') + '\n'
}

export function createMarkdownReport(repo, notes = []) {
  const languages = Object.entries(repo.languages || {})
    .sort(([, first], [, second]) => second - first)
  const dependencies = (repo.dependencies || [])
    .map(({ name, version, type }) => [name, version, type])
  const imports = [...new Set(repo.imports || [])].sort()
  const fileTree = repo.fileTree || []
  const limitations = repo.analysisLimits?.limitations || []

  const sections = [
    `# RepoLens report: ${escapeMarkdown(repo.fullName || repo.name)}`,
    '',
    `- **Repository:** ${escapeMarkdown(repo.githubUrl)}`,
    `- **Default branch:** ${escapeMarkdown(repo.defaultBranch || 'Unknown')}`,
    `- **Description:** ${escapeMarkdown(repo.description || 'No description provided.')}`,
    `- **Analyzed:** ${formatDate(repo.analyzedAt)}`,
    '',
    '## Analysis overview',
    '',
    `- **TODO markers:** ${repo.todoCount ?? 0}`,
    `- **FIXME markers:** ${repo.fixmeCount ?? 0}`,
    `- **File-tree entries:** ${fileTree.length}`,
    `- **Tree truncated:** ${repo.analysisLimits?.treeWasTruncated ? 'Yes' : 'No'}`,
    '',
    '## Languages',
    '',
    markdownTable(languages.map(([name, bytes]) => [name, bytes]), ['Language', 'Bytes']),
    '## Dependencies',
    '',
    markdownTable(dependencies, ['Package', 'Version', 'Type']),
    '## Static imports',
    '',
    imports.length
      ? imports.map((value) => `- \`${escapeMarkdown(value)}\``).join('\n') + '\n'
      : '_None recorded._\n',
    '## File tree',
    '',
    fileTree.length
      ? fileTree.map((entry) => `- \`${escapeMarkdown(entry.path)}\` — ${entry.type}${entry.type === 'file' ? ` (${entry.size || 0} bytes)` : ''}`).join('\n') + '\n'
      : '_No file-tree entries recorded._\n',
    '## Analysis limitations',
    '',
    limitations.length
      ? limitations.map((limitation) => `- ${escapeMarkdown(limitation)}`).join('\n') + '\n'
      : '_No additional limitations were reported._\n',
    '## Knowledge log',
    '',
    notes.length
      ? notes.map((note) => [
        `### ${escapeMarkdown(note.type)}: ${escapeMarkdown(note.title)}`,
        '',
        `_${formatDate(note.createdAt)}_`,
        '',
        note.content || '',
        '',
      ].join('\n')).join('\n')
      : '_No notes have been recorded._\n',
  ]

  return sections.join('\n')
}

export function downloadMarkdownReport(repo, notes) {
  const markdown = createMarkdownReport(repo, notes)
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
  const objectUrl = URL.createObjectURL(blob)
  const safeName = (repo.fullName || repo.name || 'repository')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '')
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = `${safeName || 'repository'}-repolens.md`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0)
}
