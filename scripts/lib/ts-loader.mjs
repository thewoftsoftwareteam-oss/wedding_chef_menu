import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('typescript');

export function loadTsModule(tsFilePath, cache = new Map()) {
  const absPath = path.resolve(tsFilePath);
  if (cache.has(absPath)) {
    return cache.get(absPath);
  }

  const source = fs.readFileSync(absPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    fileName: absPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    reportDiagnostics: true,
  });

  if (transpiled.diagnostics && transpiled.diagnostics.length > 0) {
    const messages = transpiled.diagnostics
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
      .join('; ');
    throw new Error(`TypeScript transpile diagnostics in ${absPath}: ${messages}`);
  }

  const moduleObj = { exports: {} };
  cache.set(absPath, moduleObj.exports);

  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      const candidate = path.resolve(path.dirname(absPath), `${specifier.replace(/\.tsx?$/, '')}.ts`);
      if (fs.existsSync(candidate)) {
        return loadTsModule(candidate, cache);
      }
    }
    return require(specifier);
  };

  const sandbox = {
    module: moduleObj,
    exports: moduleObj.exports,
    require: localRequire,
    console,
  };
  vm.runInNewContext(transpiled.outputText, sandbox, { filename: absPath });
  cache.set(absPath, moduleObj.exports);
  return moduleObj.exports;
}
