export const SLOT_CHAR = '□';

export interface TemplateNode {
  kind:
    | 'frac'
    | 'mixed'
    | 'pow'
    | 'sqrt'
    | 'cbrt'
    | 'nroot'
    | 'logBase'
    | 'abs'
    | 'integral'
    | 'diff'
    | 'sum'
    | 'prod'
    | 'matrix2'
    | 'vector'
    | 'call'
    | 'paren';
  name: string;
  start: number; // start index in expression string
  end: number; // exclusive end index
  args: { start: number; end: number; text: string }[];
}

const PREFIX_MAP: { prefix: string; kind: TemplateNode['kind']; argCount: number }[] = [
  { prefix: 'frac(', kind: 'frac', argCount: 2 },
  { prefix: 'mixed(', kind: 'mixed', argCount: 3 },
  { prefix: 'pow(', kind: 'pow', argCount: 2 },
  { prefix: '³√(', kind: 'cbrt', argCount: 1 },
  { prefix: '√(', kind: 'sqrt', argCount: 1 },
  { prefix: 'nroot(', kind: 'nroot', argCount: 2 },
  { prefix: 'logBase(', kind: 'logBase', argCount: 2 },
  { prefix: 'abs(', kind: 'abs', argCount: 1 },
  { prefix: '∫(', kind: 'integral', argCount: 4 },
  { prefix: 'diff(', kind: 'diff', argCount: 3 },
  { prefix: 'Σ(', kind: 'sum', argCount: 4 },
  { prefix: 'Π(', kind: 'prod', argCount: 4 },
];

const ATOMIC_TOKENS = [
  'PreAns',
  'Infinity',
  'False',
  'True',
  'Ans',
  'phi',
  'ran()',
  ' and ',
  ' xor ',
  ' or ',
  'not ',
  ' == ',
  ' != ',
  ' ≠ ',
  ' ≤ ',
  ' ≥ ',
];

// Find matching closing delimiter ')' or ']' starting from openIdx
export function findMatchingClose(expr: string, openIdx: number): number {
  const openCh = expr[openIdx];
  const closeCh = openCh === '(' ? ')' : openCh === '[' ? ']' : '';
  if (!closeCh) return -1;
  let depth = 0;
  for (let i = openIdx; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

// Split top-level comma arguments between innerStart .. innerEnd
function splitArgsWithRanges(
  expr: string,
  innerStart: number,
  innerEnd: number
): { start: number; end: number; text: string }[] {
  const args: { start: number; end: number; text: string }[] = [];
  let depthParen = 0;
  let depthBracket = 0;
  let segStart = innerStart;

  for (let i = innerStart; i < innerEnd; i++) {
    const ch = expr[i];
    if (ch === '(') depthParen++;
    else if (ch === ')') depthParen--;
    else if (ch === '[') depthBracket++;
    else if (ch === ']') depthBracket--;
    else if (ch === ',' && depthParen === 0 && depthBracket === 0) {
      args.push({ start: segStart, end: i, text: expr.slice(segStart, i) });
      segStart = i + 1;
    }
  }
  args.push({ start: segStart, end: innerEnd, text: expr.slice(segStart, innerEnd) });
  return args;
}

// Parse a structural template or function call starting at `pos`
export function matchTemplateAt(expr: string, pos: number): TemplateNode | null {
  for (const p of PREFIX_MAP) {
    if (expr.startsWith(p.prefix, pos)) {
      const openIdx = pos + p.prefix.length - 1;
      const closeIdx = findMatchingClose(expr, openIdx);
      if (closeIdx === -1) return null;
      const args = splitArgsWithRanges(expr, openIdx + 1, closeIdx);
      if (args.length !== p.argCount) return null;
      return {
        kind: p.kind,
        name: p.prefix.slice(0, -1),
        start: pos,
        end: closeIdx + 1,
        args,
      };
    }
  }

  // Match 2x2 Matrix literal: [[a,b],[c,d]]
  if (expr.startsWith('[[', pos)) {
    const outerClose = findMatchingClose(expr, pos);
    if (outerClose !== -1) {
      const rows = splitArgsWithRanges(expr, pos + 1, outerClose);
      if (rows.length === 2 && rows[0].text.startsWith('[') && rows[1].text.startsWith('[')) {
        const r0Close = findMatchingClose(expr, rows[0].start);
        const r1Close = findMatchingClose(expr, rows[1].start);
        if (r0Close !== -1 && r1Close !== -1) {
          const c0 = splitArgsWithRanges(expr, rows[0].start + 1, r0Close);
          const c1 = splitArgsWithRanges(expr, rows[1].start + 1, r1Close);
          if (c0.length === 2 && c1.length === 2) {
            return {
              kind: 'matrix2',
              name: 'matrix',
              start: pos,
              end: outerClose + 1,
              args: [...c0, ...c1],
            };
          }
        }
      }
    }
  }

  // Match vector/list literal: [a,b,...]
  if (expr[pos] === '[' && !expr.startsWith('[[', pos)) {
    const closeIdx = findMatchingClose(expr, pos);
    if (closeIdx !== -1) {
      const args = splitArgsWithRanges(expr, pos + 1, closeIdx);
      return {
        kind: 'vector',
        name: 'vector',
        start: pos,
        end: closeIdx + 1,
        args,
      };
    }
  }

  // Match generic function calls like Sin(□), gcd(□,□), det([[□,□],[□,□]])
  const rest = expr.slice(pos);
  const fnMatch = rest.match(/^([a-zA-Z][a-zA-Z0-9⁻¹]*)\(/);
  if (fnMatch && fnMatch[1]) {
    const fnName = fnMatch[1];
    const openIdx = pos + fnName.length;
    const closeIdx = findMatchingClose(expr, openIdx);
    if (closeIdx !== -1) {
      const args = splitArgsWithRanges(expr, openIdx + 1, closeIdx);
      return {
        kind: 'call',
        name: fnName,
        start: pos,
        end: closeIdx + 1,
        args,
      };
    }
  }

  // Match parenthesized group literal: (expr)
  if (expr[pos] === '(') {
    const closeIdx = findMatchingClose(expr, pos);
    if (closeIdx !== -1) {
      return {
        kind: 'paren',
        name: '(',
        start: pos,
        end: closeIdx + 1,
        args: [{ start: pos + 1, end: closeIdx, text: expr.slice(pos + 1, closeIdx) }],
      };
    }
  }

  return null;
}

// Collect all template nodes recursively from expression
export function collectTemplates(expr: string, start = 0, end = expr.length): TemplateNode[] {
  const nodes: TemplateNode[] = [];
  let i = start;
  while (i < end) {
    const t = matchTemplateAt(expr, i);
    if (t && t.end <= end) {
      nodes.push(t);
      for (const arg of t.args) {
        nodes.push(...collectTemplates(expr, arg.start, arg.end));
      }
      i = t.end;
    } else {
      i++;
    }
  }
  return nodes;
}

// Check if an argument is a single empty placeholder box
function isSingleEmptySlot(expr: string, s: number, e: number): boolean {
  return e - s === 1 && expr[s] === SLOT_CHAR;
}

// Compute all valid interactive cursor positions (never inside template boilerplate like "frac(" or ",")
export function getValidCursorStops(expr: string, start = 0, end = expr.length): number[] {
  const stops = new Set<number>();

  const walk = (s: number, e: number) => {
    if (isSingleEmptySlot(expr, s, e)) {
      stops.add(s);
      return;
    }
    stops.add(s);
    let i = s;
    while (i < e) {
      const t = matchTemplateAt(expr, i);
      if (t && t.end <= e) {
        stops.add(t.start);
        for (const arg of t.args) {
          walk(arg.start, arg.end);
        }
        stops.add(t.end);
        i = t.end;
        continue;
      }

      const atomic = ATOMIC_TOKENS.find((tok) => expr.startsWith(tok, i) && i + tok.length <= e);
      if (atomic) {
        stops.add(i);
        i += atomic.length;
        stops.add(i);
        continue;
      }

      if (expr[i] === SLOT_CHAR) {
        stops.add(i);
        i++;
      } else {
        stops.add(i);
        i++;
        stops.add(i);
      }
    }
    stops.add(e);
  };

  walk(start, end);
  return Array.from(stops).sort((a, b) => a - b);
}

// Snap an arbitrary cursor index to the nearest valid editable stop
export function snapCursorPos(expr: string, pos: number): number {
  const stops = getValidCursorStops(expr);
  if (stops.length === 0) return 0;
  let best = stops[0];
  let bestDist = Math.abs(pos - best);
  for (const s of stops) {
    const d = Math.abs(pos - s);
    if (d < bestDist) {
      best = s;
      bestDist = d;
    }
  }
  return best;
}

// Find innermost template containing cursorPos inside one of its arguments
function findEnclosingTemplate(
  expr: string,
  cursorPos: number
): { node: TemplateNode; argIndex: number } | null {
  const all = collectTemplates(expr);
  let best: { node: TemplateNode; argIndex: number } | null = null;
  for (const node of all) {
    for (let idx = 0; idx < node.args.length; idx++) {
      const arg = node.args[idx];
      if (cursorPos >= arg.start && cursorPos <= arg.end) {
        if (!best || node.end - node.start < best.node.end - best.node.start) {
          best = { node, argIndex: idx };
        }
      }
    }
  }
  return best;
}

const VERTICAL_TEMPLATE_KINDS = new Set<TemplateNode['kind']>([
  'frac',
  'mixed',
  'pow',
  'nroot',
  'logBase',
  'integral',
  'sum',
  'prod',
  'matrix2',
]);

export function isInsideVerticalTemplate(expr: string, cursorPos: number): boolean {
  const enc = findEnclosingTemplate(expr, cursorPos);
  return Boolean(enc && VERTICAL_TEMPLATE_KINDS.has(enc.node.kind));
}

export function findVerticalTemplateTarget(
  expr: string,
  cursorPos: number,
  dir: 'up' | 'down'
): number | null {
  const enc = findEnclosingTemplate(expr, cursorPos);
  if (!enc) return null;
  const { node, argIndex } = enc;
  let targetArg = -1;
  if (node.kind === 'frac') {
    if (dir === 'down' && argIndex === 0) targetArg = 1;
    if (dir === 'up' && argIndex === 1) targetArg = 0;
  } else if (node.kind === 'mixed') {
    if (dir === 'down' && argIndex === 1) targetArg = 2;
    if (dir === 'up' && argIndex === 2) targetArg = 1;
    if (dir === 'up' && argIndex === 0) targetArg = 1;
    if (dir === 'down' && argIndex === 0) targetArg = 2;
  } else if (node.kind === 'pow') {
    if (dir === 'up' && argIndex === 0) targetArg = 1;
    if (dir === 'down' && argIndex === 1) targetArg = 0;
  } else if (node.kind === 'nroot') {
    if (dir === 'up' && argIndex === 1) targetArg = 0;
    if (dir === 'down' && argIndex === 0) targetArg = 1;
  } else if (node.kind === 'logBase') {
    if (dir === 'down' && argIndex === 1) targetArg = 0;
    if (dir === 'up' && argIndex === 0) targetArg = 1;
  } else if (node.kind === 'integral' || node.kind === 'sum' || node.kind === 'prod') {
    if (dir === 'up' && argIndex === 2) targetArg = 3;
    if (dir === 'down' && argIndex === 3) targetArg = 2;
    if (dir === 'up' && argIndex === 0) targetArg = 3;
    if (dir === 'down' && argIndex === 0) targetArg = 2;
  } else if (node.kind === 'matrix2') {
    if (dir === 'down' && argIndex < 2) targetArg = argIndex + 2;
    if (dir === 'up' && argIndex >= 2) targetArg = argIndex - 2;
  }
  if (targetArg !== -1 && node.args[targetArg]) {
    const tArg = node.args[targetArg];
    return snapCursorPos(expr, tArg.text === SLOT_CHAR ? tArg.start : tArg.end);
  }
  return null;
}

// Smart 4-way D-pad movement respecting nested MathPrint templates
export function moveCursorSmart(
  expr: string,
  cursorPos: number,
  dir: 'left' | 'right' | 'up' | 'down'
): number {
  if (dir === 'up' || dir === 'down') {
    const target = findVerticalTemplateTarget(expr, cursorPos, dir);
    if (target !== null) return target;
    if (dir === 'down') return snapCursorPos(expr, expr.length);
    return snapCursorPos(expr, 0);
  }

  const stops = getValidCursorStops(expr);
  const snapped = snapCursorPos(expr, cursorPos);
  const idx = stops.indexOf(snapped);
  if (dir === 'left') {
    return idx > 0 ? stops[idx - 1] : stops[0] ?? 0;
  }
  return idx >= 0 && idx < stops.length - 1 ? stops[idx + 1] : stops[stops.length - 1] ?? expr.length;
}

// Extract preceding operand immediately before `cursorPos` so x/y or x^y wraps e.g. `2` -> `frac(2,□)`
function extractPrecedingOperand(expr: string, cursorPos: number): { start: number; text: string } | null {
  if (cursorPos === 0) return null;
  const before = expr.slice(0, cursorPos);
  // Check if right after a completed template or parenthesized group
  if (before.endsWith(')') || before.endsWith(']')) {
    const closeChar = before[before.length - 1];
    const openChar = closeChar === ')' ? '(' : '[';
    let depth = 0;
    let openIdx = -1;
    for (let i = cursorPos - 1; i >= 0; i--) {
      if (expr[i] === closeChar) depth++;
      else if (expr[i] === openChar) {
        depth--;
        if (depth === 0) {
          openIdx = i;
          break;
        }
      }
    }
    if (openIdx !== -1) {
      let nameStart = openIdx;
      while (nameStart > 0 && /[a-zA-Z0-9_³√∫ΣΠ⁻¹]/.test(expr[nameStart - 1])) {
        nameStart--;
      }
      return { start: nameStart, text: expr.slice(nameStart, cursorPos) };
    }
  }
  const m = before.match(/(PreAns|Ans|[0-9]+(?:\.[0-9]+)?|[a-zA-Zπe]+)$/);
  if (m && m[1]) {
    return { start: cursorPos - m[1].length, text: m[1] };
  }
  return null;
}

function areDelimsBalanced(expr: string, openCh: string, closeCh: string): boolean {
  let d = 0;
  for (const ch of expr) {
    if (ch === openCh) d++;
    else if (ch === closeCh) {
      d--;
      if (d < 0) return false;
    }
  }
  return d === 0;
}

export function insertSmartToken(
  expr: string,
  cursorPos: number,
  token: string,
  offsetBack?: number,
  options?: { wrapPrecedingOperand?: boolean }
): { expression: string; cursorPos: number } {
  const pos = snapCursorPos(expr, cursorPos);

  // If user presses ')' or ']' right before a balanced closing delimiter, step past it cleanly
  if (token === ')' && expr[pos] === ')' && areDelimsBalanced(expr, '(', ')')) {
    return { expression: expr, cursorPos: snapCursorPos(expr, pos + 1) };
  }
  if (token === ']' && expr[pos] === ']' && areDelimsBalanced(expr, '[', ']')) {
    return { expression: expr, cursorPos: snapCursorPos(expr, pos + 1) };
  }

  // Auto-calculate offsetBack to place cursor directly on first empty slot if present
  const firstSlotIdx = token.indexOf(SLOT_CHAR);
  const resolvedOffsetBack =
    offsetBack !== undefined
      ? offsetBack
      : firstSlotIdx !== -1
        ? token.length - firstSlotIdx
        : 0;

  // Wrap preceding operand for frac(□,□), pow(□,...), mod(□,□), nPr(□,□), nCr(□,□)
  if (options?.wrapPrecedingOperand && expr[pos] !== SLOT_CHAR) {
    const op = extractPrecedingOperand(expr, pos);
    if (op) {
      if (
        token === 'frac(□,□)' ||
        token === 'mod(□,□)' ||
        token === 'nPr(□,□)' ||
        token === 'nCr(□,□)'
      ) {
        const prefix = token.slice(0, token.indexOf('(') + 1);
        const wrapped = `${prefix}${op.text},□)`;
        const nextExpr = expr.slice(0, op.start) + wrapped + expr.slice(pos);
        const targetCursor = op.start + `${prefix}${op.text},`.length;
        return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, targetCursor) };
      }
      if (token.startsWith('pow(□,')) {
        const expPart = token.slice('pow(□,'.length);
        const wrapped = `pow(${op.text},${expPart}`;
        const nextExpr = expr.slice(0, op.start) + wrapped + expr.slice(pos);
        const targetCursor =
          expPart === '□)'
            ? op.start + `pow(${op.text},`.length
            : op.start + wrapped.length;
        return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, targetCursor) };
      }
    }
  }

  // If cursor sits right on an empty slot □, replace the □ cleanly with the inserted token
  if (expr[pos] === SLOT_CHAR) {
    const nextExpr = expr.slice(0, pos) + token + expr.slice(pos + 1);
    const nextCursor = snapCursorPos(nextExpr, pos + token.length - resolvedOffsetBack);
    return { expression: nextExpr, cursorPos: nextCursor };
  }

  const nextExpr = expr.slice(0, pos) + token + expr.slice(pos);
  const nextCursor = snapCursorPos(nextExpr, pos + token.length - resolvedOffsetBack);
  return { expression: nextExpr, cursorPos: nextCursor };
}

export function backspaceSmart(
  expr: string,
  cursorPos: number
): { expression: string; cursorPos: number } {
  const pos = snapCursorPos(expr, cursorPos);
  if (expr.length === 0) return { expression: '', cursorPos: 0 };

  const enc = findEnclosingTemplate(expr, pos);

  // If cursor sits on empty □ inside a template
  if (expr[pos] === SLOT_CHAR && enc) {
    const { node, argIndex } = enc;
    if (pos === node.args[argIndex].start) {
      const allEmptyOrDefault = node.args.every(
        (a) => a.text === SLOT_CHAR || a.text === 'x' || a.text === 'k'
      );
      if (allEmptyOrDefault) {
        const outer = findEnclosingTemplate(expr, node.start);
        if (outer) {
          const nextExpr = expr.slice(0, node.start) + SLOT_CHAR + expr.slice(node.end);
          return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, node.start) };
        }
        const nextExpr = expr.slice(0, node.start) + expr.slice(node.end);
        return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, node.start) };
      }
      if (argIndex > 0) {
        const prevArg = node.args[argIndex - 1];
        return { expression: expr, cursorPos: snapCursorPos(expr, prevArg.end) };
      }
      return { expression: expr, cursorPos: snapCursorPos(expr, node.start) };
    }
  }

  if (pos === 0) return { expression: expr, cursorPos: 0 };

  // If cursor sits right at the start of an argument inside a template
  if (enc) {
    const { node, argIndex } = enc;
    const arg = node.args[argIndex];
    if (pos === arg.start) {
      if (argIndex > 0) {
        const prevArg = node.args[argIndex - 1];
        return { expression: expr, cursorPos: snapCursorPos(expr, prevArg.end) };
      }
      return { expression: expr, cursorPos: snapCursorPos(expr, node.start) };
    }
  }

  // If cursor is right after a completed template (e.g., `frac(1,2)|` or `Sin(□)|`)
  const allTemplates = collectTemplates(expr);
  const endedHere = allTemplates.find((t) => t.end === pos);
  if (endedHere) {
    const allEmpty = endedHere.args.every(
      (a) => a.text === SLOT_CHAR || a.text === 'x' || a.text === 'k'
    );
    if (allEmpty) {
      const outer = findEnclosingTemplate(expr, endedHere.start);
      if (outer) {
        const nextExpr = expr.slice(0, endedHere.start) + SLOT_CHAR + expr.slice(endedHere.end);
        return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, endedHere.start) };
      }
      const nextExpr = expr.slice(0, endedHere.start) + expr.slice(endedHere.end);
      return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, endedHere.start) };
    }
    const lastArg = endedHere.args[endedHere.args.length - 1];
    return {
      expression: expr,
      cursorPos: snapCursorPos(expr, lastArg.text === SLOT_CHAR ? lastArg.start : lastArg.end),
    };
  }

  // Check if deleting an atomic multi-char token immediately ending at pos
  for (const tok of ATOMIC_TOKENS) {
    if (pos >= tok.length && expr.slice(pos - tok.length, pos) === tok) {
      const delStart = pos - tok.length;
      if (enc) {
        const arg = enc.node.args[enc.argIndex];
        if (delStart === arg.start && pos === arg.end) {
          const nextExpr = expr.slice(0, arg.start) + SLOT_CHAR + expr.slice(arg.end);
          return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, arg.start) };
        }
      }
      const nextExpr = expr.slice(0, delStart) + expr.slice(pos);
      return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, delStart) };
    }
  }

  // Delete single character at pos - 1 inside an argument (restore SLOT_CHAR if deleting last char)
  const delCharIdx = pos - 1;
  if (enc) {
    const { node, argIndex } = enc;
    const arg = node.args[argIndex];
    if (delCharIdx >= arg.start && delCharIdx < arg.end) {
      const nestedTemplates = collectTemplates(expr, arg.start, arg.end);
      const nestedEnded = nestedTemplates.find((nt) => nt.end === pos);
      if (nestedEnded) {
        const nextExpr = expr.slice(0, nestedEnded.start) + SLOT_CHAR + expr.slice(nestedEnded.end);
        return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, nestedEnded.start) };
      }
      if (arg.end - arg.start === 1) {
        const nextExpr = expr.slice(0, arg.start) + SLOT_CHAR + expr.slice(arg.end);
        return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, arg.start) };
      }
      const nextExpr = expr.slice(0, delCharIdx) + expr.slice(pos);
      return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, delCharIdx) };
    }
  }

  const nextExpr = expr.slice(0, delCharIdx) + expr.slice(pos);
  return { expression: nextExpr, cursorPos: snapCursorPos(nextExpr, delCharIdx) };
}

// Convert MathPrint template syntax (`frac(a,b)`, `mixed(w,a,b)`, `pow(b,e)`) to standard math syntax
export function toPlainMathExpression(expr: string): string {
  let out = '';
  let i = 0;
  while (i < expr.length) {
    const t = matchTemplateAt(expr, i);
    if (t) {
      const args = t.args.map((a) => toPlainMathExpression(a.text));
      if (t.kind === 'frac') {
        out += `((${args[0]})/(${args[1]}))`;
      } else if (t.kind === 'mixed') {
        const w = args[0].trim();
        if (w.startsWith('-') || w.startsWith('(-')) {
          out += `((${w})-((${args[1]})/(${args[2]})))`;
        } else {
          out += `((${w})+((${args[1]})/(${args[2]})))`;
        }
      } else if (t.kind === 'pow') {
        out += `((${args[0]})^(${args[1]}))`;
      } else if (t.kind === 'sqrt') {
        out += `√(${args[0]})`;
      } else if (t.kind === 'cbrt') {
        out += `³√(${args[0]})`;
      } else if (t.kind === 'nroot') {
        out += `nroot(${args[0]},${args[1]})`;
      } else if (t.kind === 'logBase') {
        out += `logBase(${args[0]},${args[1]})`;
      } else if (t.kind === 'abs') {
        out += `abs(${args[0]})`;
      } else if (t.kind === 'integral') {
        out += `∫(${args[0]},${args[1]},${args[2]},${args[3]})`;
      } else if (t.kind === 'diff') {
        out += `diff(${args[0]},${args[1]},${args[2]})`;
      } else if (t.kind === 'sum') {
        out += `Σ(${args[0]},${args[1]},${args[2]},${args[3]})`;
      } else if (t.kind === 'prod') {
        out += `Π(${args[0]},${args[1]},${args[2]},${args[3]})`;
      } else if (t.kind === 'matrix2') {
        out += `[[${args[0]},${args[1]}],[${args[2]},${args[3]}]]`;
      } else if (t.kind === 'vector') {
        out += `[${args.join(',')}]`;
      } else if (t.kind === 'call') {
        out += `${t.name}(${args.join(',')})`;
      } else if (t.kind === 'paren') {
        out += `(${args[0]})`;
      }
      i = t.end;
    } else {
      out += expr[i];
      i++;
    }
  }
  return out;
}

// Jump to next or previous empty placeholder slot `□` (wrapping around)
export function findNextEmptySlot(
  expr: string,
  cursorPos: number,
  dir: 'next' | 'prev' = 'next'
): number | null {
  const slots: number[] = [];
  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === SLOT_CHAR) slots.push(i);
  }
  if (slots.length === 0) return null;

  if (dir === 'next') {
    const after = slots.find((idx) => idx > cursorPos);
    return after !== undefined ? after : slots[0];
  }
  for (let i = slots.length - 1; i >= 0; i--) {
    if (slots[i] < cursorPos) return slots[i];
  }
  return slots[slots.length - 1];
}

