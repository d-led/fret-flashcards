#!/usr/bin/env node
"use strict";

/**
 * jscpd duplicate run for Commentray: same detection as the stock CLI, but the summary table
 * uses a green header when there are no duplicated lines, yellow when duplication is
 * under 1% of total lines, and red otherwise (cli-table3 defaults the header to red).
 */
const { join } = require("node:path");
const { getJscpdReport } = require("jscpd");

const THRESHOLD_PERCENT = 1;

const TABLE_HEAD = [
  "Format",
  "Files analyzed",
  "Total lines",
  "Total tokens",
  "Clones found",
  "Duplicated lines",
  "Duplicated tokens",
];

const JSCPD_IGNORE =
  process.env.COMMENTRAY_JSCPD_IGNORE ||
  "**/node_modules/**,**/dist/**,**/coverage/**,**/.cache/**,**/.git/**,packages/code-commentray-static/site/**,*.vsix,.yarn/**";

const ansi = (code) => (text) => `\u001b[${code}m${text}\u001b[0m`;
const green = ansi(32);
const yellow = ansi(33);
const red = ansi(31);
const grey = ansi(90);
const bold = ansi(1);

function headerColorize(total) {
  if (total.duplicatedLines === 0) {
    return green;
  }
  if (total.percentage < THRESHOLD_PERCENT) {
    return yellow;
  }
  return red;
}

function statisticRow(format, statistic) {
  return [
    format,
    `${statistic.sources}`,
    `${statistic.lines}`,
    `${statistic.tokens}`,
    `${statistic.clones}`,
    `${statistic.duplicatedLines} (${statistic.percentage.toFixed(2)}%)`,
    `${statistic.duplicatedTokens} (${statistic.percentageTokens.toFixed(2)}%)`,
  ];
}

function visibleLength(text) {
  let visible = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\u001b") {
      const end = text.indexOf("m", i);
      if (end === -1) {
        break;
      }
      i = end;
      continue;
    }
    visible++;
  }
  return visible;
}

function printTable(rows) {
  const widths = rows[0].map((_, column) =>
    Math.max(...rows.map((row) => visibleLength(row[column]))),
  );
  const border = (left, middle, right) =>
    left + widths.map((width) => "─".repeat(width + 2)).join(middle) + right;
  const formatRow = (row) =>
    "│" +
    row
      .map((cell, column) => ` ${cell}${" ".repeat(widths[column] - visibleLength(cell))} `)
      .join("│") +
    "│";

  console.log(border("┌", "┬", "┐"));
  console.log(formatRow(rows[0]));
  console.log(border("├", "┼", "┤"));
  rows.slice(1).forEach((row) => console.log(formatRow(row)));
  console.log(border("└", "┴", "┘"));
}

function printSummary(report) {
  const { statistics } = report;
  const colorize = headerColorize(statistics.total);
  const rows = [
    TABLE_HEAD.map((header) => colorize(header)),
    ...Object.entries(statistics.formats)
      .filter(([, format]) => format.sources)
      .map(([name, format]) => statisticRow(name, format)),
    statisticRow(bold("Total:"), statistics.total),
  ];
  printTable(rows);
  console.log(grey(`Found ${report.duplicates.length} clones.`));
}

function detectDuplicates() {
  return getJscpdReport([
    ".",
    "--format",
    "typescript,javascript",
    "--ignore",
    JSCPD_IGNORE,
    "--min-lines",
    "10",
    "--min-tokens",
    "70",
    "--mode",
    "strict",
    "--threshold",
    String(THRESHOLD_PERCENT),
  ]);
}

const repoRoot = join(__dirname, "..");
process.chdir(repoRoot);

try {
  const report = detectDuplicates();
  printSummary(report);
  if (report.statistics.total.percentage > THRESHOLD_PERCENT) {
    console.error(
      `ERROR: jscpd found too many duplicates (${report.statistics.total.percentage.toFixed(2)}%) over threshold (${THRESHOLD_PERCENT}%)`,
    );
    process.exit(1);
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
