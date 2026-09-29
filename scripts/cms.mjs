#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const exportDir = path.join(root, "docs", "generated");
const contentTypeFile = path.join(root, "docs", "generated", "content-types.json");

const ensureExportDir = () => {
  fs.mkdirSync(exportDir, { recursive: true });
};

const readArgs = () => {
  const [command, ...rest] = process.argv.slice(2);
  return { command, rest };
};

const parseFlag = (rest, flag, fallback = "") => {
  const index = rest.indexOf(flag);
  return index >= 0 ? rest[index + 1] ?? fallback : fallback;
};

const loadExport = () => {
  ensureExportDir();
  if (!fs.existsSync(contentTypeFile)) {
    fs.writeFileSync(contentTypeFile, JSON.stringify({ contentTypes: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(contentTypeFile, "utf8"));
};

const saveExport = (data) => {
  ensureExportDir();
  fs.writeFileSync(contentTypeFile, JSON.stringify(data, null, 2));
};

const createContentType = (rest) => {
  const uid = parseFlag(rest, "--uid", "api::example.example");
  const apiId = parseFlag(rest, "--api-id", "example");
  const displayName = parseFlag(rest, "--display-name", "Example");
  const kind = parseFlag(rest, "--kind", "collectionType");

  const data = loadExport();
  data.contentTypes.push({
    uid,
    apiId,
    displayName,
    kind,
    fields: [],
  });
  saveExport(data);

  console.log(`Created content type scaffold for ${displayName} (${uid}).`);
};

const generateTypes = () => {
  const data = loadExport();
  const lines = [
    "// Generated type sketch from exported content model definitions.",
    "",
  ];

  for (const contentType of data.contentTypes) {
    const typeName = contentType.displayName.replace(/\s+/g, "");
    lines.push(`export type ${typeName}Entry = {`);
    for (const field of contentType.fields ?? []) {
      lines.push(`  ${field.name}: unknown;`);
    }
    lines.push("};", "");
  }

  const outputPath = path.join(exportDir, "schema-types.d.ts");
  fs.writeFileSync(outputPath, lines.join("\n"));
  console.log(`Wrote ${outputPath}`);
};

const exportModels = () => {
  const data = loadExport();
  const outputPath = path.join(exportDir, "model-export.json");
  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        ...data,
      },
      null,
      2,
    ),
  );
  console.log(`Wrote ${outputPath}`);
};

const main = () => {
  const { command, rest } = readArgs();

  switch (command) {
    case "create-content-type":
      createContentType(rest);
      break;
    case "generate-types":
      generateTypes();
      break;
    case "export-models":
      exportModels();
      break;
    default:
      console.log(
        "Usage:\n" +
          "  node scripts/cms.js create-content-type --uid api::product.product --api-id product --display-name Product\n" +
          "  node scripts/cms.js generate-types\n" +
          "  node scripts/cms.js export-models",
      );
  }
};

main();
