import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');

function escapeSingleQuoted(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

function hasExportKeyword(node) {
  const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : node.modifiers;
  return Boolean(modifiers?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword));
}

function findDishesArray(sourceFile) {
  for (const stmt of sourceFile.statements) {
    if (!ts.isVariableStatement(stmt) || !hasExportKeyword(stmt)) {
      continue;
    }
    for (const decl of stmt.declarationList.declarations) {
      if (
        ts.isIdentifier(decl.name) &&
        decl.name.text === 'DISHES' &&
        decl.initializer &&
        ts.isArrayLiteralExpression(decl.initializer)
      ) {
        return decl.initializer;
      }
    }
  }
  throw new Error('Could not locate exported `DISHES` array literal.');
}

function analyzeDishesArray(sourceText) {
  const sf = ts.createSourceFile('dishes.ts', sourceText, ts.ScriptTarget.Latest, true);
  const arrayLiteral = findDishesArray(sf);

  const callsById = new Map();
  const existingIds = new Set();
  let maxDishNum = 0;
  let maxOrder = 0;

  for (const element of arrayLiteral.elements) {
    if (
      !ts.isCallExpression(element) ||
      !ts.isIdentifier(element.expression) ||
      element.expression.text !== 'createDish'
    ) {
      continue;
    }

    const [orderArg, idArg] = element.arguments;
    if (orderArg && ts.isNumericLiteral(orderArg)) {
      const parsedOrder = Number(orderArg.text);
      if (Number.isFinite(parsedOrder)) {
        maxOrder = Math.max(maxOrder, parsedOrder);
      }
    }
    if (idArg && ts.isStringLiteral(idArg)) {
      const id = idArg.text;
      existingIds.add(id);
      callsById.set(id, element);
      const numMatch = /^dish-(\d+)$/.exec(id);
      if (numMatch) {
        maxDishNum = Math.max(maxDishNum, Number(numMatch[1]));
      }
    }
  }

  return { sf, arrayLiteral, callsById, existingIds, maxDishNum, maxOrder };
}

function findObjectProperty(objLiteral, propName) {
  for (const prop of objLiteral.properties) {
    if (!ts.isPropertyAssignment(prop)) {
      continue;
    }
    if (
      (ts.isIdentifier(prop.name) && prop.name.text === propName) ||
      (ts.isStringLiteral(prop.name) && prop.name.text === propName)
    ) {
      return prop;
    }
  }
  return null;
}

export function inspectDishesAllocation(sourceText) {
  const { existingIds, maxDishNum, maxOrder } = analyzeDishesArray(sourceText);
  return {
    existingIds,
    maxDishNum,
    maxOrder,
    nextDishNum: maxDishNum + 1,
    nextOrder: maxOrder + 1,
  };
}

export function updateDishesSource(sourceText, { setUniqueIds = [], newDishes = [] } = {}) {
  const { sf, arrayLiteral, callsById, existingIds, maxDishNum, maxOrder } =
    analyzeDishesArray(sourceText);

  const edits = [];
  const updatedIds = [];
  const seenUniqueIds = new Set();

  for (const id of setUniqueIds) {
    if (seenUniqueIds.has(id)) {
      continue;
    }
    seenUniqueIds.add(id);

    const call = callsById.get(id);
    if (!call) {
      throw new Error(`Cannot set photoSource on unknown dish ID "${id}".`);
    }

    if (call.arguments.length === 4) {
      const endPos = call.arguments[3].getEnd();
      edits.push({
        start: endPos,
        end: endPos,
        text: ", { photoSource: 'unique' }",
        seq: edits.length,
      });
      updatedIds.push(id);
      continue;
    }

    if (call.arguments.length < 5) {
      throw new Error(
        `Unexpected createDish() argument count (${call.arguments.length}) for "${id}".`,
      );
    }

    const optsArg = call.arguments[4];
    if (!ts.isObjectLiteralExpression(optsArg)) {
      throw new Error(
        `Expected 5th argument of createDish() for "${id}" to be an object literal.`,
      );
    }

    const photoProp = findObjectProperty(optsArg, 'photoSource');
    if (photoProp) {
      if (ts.isStringLiteral(photoProp.initializer) && photoProp.initializer.text === 'unique') {
        continue;
      }
      edits.push({
        start: photoProp.initializer.getStart(sf),
        end: photoProp.initializer.getEnd(),
        text: "'unique'",
        seq: edits.length,
      });
      updatedIds.push(id);
      continue;
    }

    if (optsArg.properties.length === 0) {
      edits.push({
        start: optsArg.getStart(sf),
        end: optsArg.getEnd(),
        text: "{ photoSource: 'unique' }",
        seq: edits.length,
      });
      updatedIds.push(id);
      continue;
    }

    const lastProp = optsArg.properties[optsArg.properties.length - 1];
    const optsText = sourceText.slice(optsArg.getStart(sf), optsArg.getEnd());
    if (!optsText.includes('\n')) {
      edits.push({
        start: lastProp.getEnd(),
        end: optsArg.getEnd(),
        text: ", photoSource: 'unique' }",
        seq: edits.length,
      });
    } else {
      const propStart = lastProp.getStart(sf);
      const lineStart = sourceText.lastIndexOf('\n', propStart) + 1;
      const indentMatch = /^\s*/.exec(sourceText.slice(lineStart, propStart));
      const indent = indentMatch ? indentMatch[0] : '    ';
      if (optsArg.properties.hasTrailingComma) {
        const commaIdx = sourceText.indexOf(',', lastProp.getEnd());
        const insertAt = commaIdx !== -1 ? commaIdx + 1 : lastProp.getEnd();
        edits.push({
          start: insertAt,
          end: insertAt,
          text: `\n${indent}photoSource: 'unique',`,
          seq: edits.length,
        });
      } else {
        edits.push({
          start: lastProp.getEnd(),
          end: lastProp.getEnd(),
          text: `,\n${indent}photoSource: 'unique',`,
          seq: edits.length,
        });
      }
    }
    updatedIds.push(id);
  }

  const addedDishes = [];
  if (newDishes.length > 0) {
    let nextDishNum = maxDishNum + 1;
    let nextOrder = maxOrder + 1;
    const allocatedIds = new Set(existingIds);
    const lines = [];

    for (const dish of newDishes) {
      let id = dish.id;
      if (!id) {
        while (allocatedIds.has(`dish-${nextDishNum}`)) {
          nextDishNum += 1;
        }
        id = `dish-${nextDishNum}`;
        nextDishNum += 1;
      } else if (allocatedIds.has(id)) {
        throw new Error(`New dish ID "${id}" already exists in DISHES.`);
      }
      allocatedIds.add(id);

      const order = dish.order ?? nextOrder;
      nextOrder = Math.max(nextOrder + 1, order + 1);

      const optsParts = [];
      if (dish.isPublished === false) {
        optsParts.push('isPublished: false');
      }
      optsParts.push(`photoSource: '${escapeSingleQuoted(dish.photoSource ?? 'unique')}'`);

      lines.push(
        `  createDish(${order}, '${escapeSingleQuoted(id)}', '${escapeSingleQuoted(dish.name)}', '${escapeSingleQuoted(dish.categoryId)}', { ${optsParts.join(', ')} }),`,
      );
      addedDishes.push({
        id,
        order,
        name: dish.name,
        categoryId: dish.categoryId,
      });
    }

    if (arrayLiteral.elements.length > 0 && !arrayLiteral.elements.hasTrailingComma) {
      const lastEl = arrayLiteral.elements[arrayLiteral.elements.length - 1];
      const commaPos = lastEl.getEnd();
      edits.push({
        start: commaPos,
        end: commaPos,
        text: ',',
        seq: edits.length,
      });
    }

    const closeBracketPos = arrayLiteral.getEnd() - 1;
    const lastLineBreak = sourceText.lastIndexOf('\n', closeBracketPos);
    const lineBeforeBracket =
      lastLineBreak !== -1 ? sourceText.slice(lastLineBreak + 1, closeBracketPos) : '';

    if (lastLineBreak !== -1 && lineBeforeBracket.trim() === '') {
      const insertPos = lastLineBreak + 1;
      edits.push({
        start: insertPos,
        end: insertPos,
        text: `${lines.join('\n')}\n`,
        seq: edits.length,
      });
    } else {
      edits.push({
        start: closeBracketPos,
        end: closeBracketPos,
        text: `\n${lines.join('\n')}\n`,
        seq: edits.length,
      });
    }
  }

  edits.sort((a, b) => {
    if (b.start !== a.start) {
      return b.start - a.start;
    }
    return b.seq - a.seq;
  });

  let updatedText = sourceText;
  for (const edit of edits) {
    updatedText =
      updatedText.slice(0, edit.start) + edit.text + updatedText.slice(edit.end);
  }

  return {
    sourceText: updatedText,
    changed: updatedText !== sourceText,
    updatedIds,
    addedDishes,
  };
}
