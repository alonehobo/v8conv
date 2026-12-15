var BslQueryBuilderCore = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    alignUnionColumns: () => alignUnionColumns,
    assertNever: () => assertNever,
    checkQuery: () => checkQuery,
    cleanBslLiteral: () => cleanBslLiteral,
    extractBslQuery: () => extractBslQuery,
    extractParametersFromExpression: () => extractParametersFromExpression,
    extractParametersFromPackage: () => extractParametersFromPackage,
    extractParametersFromRawString: () => extractParametersFromRawString,
    findBslLiterals: () => findBslLiterals,
    formatExpression: () => formatExpression,
    formatSdbl: () => formatSdbl,
    formatToBslLiteral: () => formatToBslLiteral,
    generateBslQueryWithProcessing: () => generateBslQueryWithProcessing,
    generateBslSimpleQuery: () => generateBslSimpleQuery,
    getAllTablesFromClauses: () => getAllTablesFromClauses,
    getStandardAttributes: () => getStandardAttributes,
    getTableKey: () => getTableKey,
    getVirtualTables: () => getVirtualTables,
    hasRuntimeColumns: () => hasRuntimeColumns,
    isAggregateExpression: () => isAggregateExpression,
    normalizeFromClauses: () => normalizeFromClauses,
    parseSdbl: () => parseSdbl,
    queryStandardFieldNames: () => queryStandardFieldNames,
    replaceAliasInExpression: () => replaceAliasInExpression,
    replaceAliasInRawString: () => replaceAliasInRawString,
    semanticallyEqual: () => semanticallyEqual,
    transformExpression: () => transformExpression,
    traverseExpression: () => traverseExpression,
    traverseSelectStatement: () => traverseSelectStatement,
    traverseTableSource: () => traverseTableSource
  });

  // vendor/cdt41-query-builder/sdbl/sdblTokens.ts
  var KEYWORD_CANONICAL_MAP = {
    // Russian primary keywords
    \u0412\u042B\u0411\u0420\u0410\u0422\u042C: "SELECT" /* Select */,
    \u0418\u0417: "FROM" /* From */,
    \u0413\u0414\u0415: "WHERE" /* Where */,
    \u0418: "AND" /* And */,
    \u0418\u041B\u0418: "OR" /* Or */,
    \u041D\u0415: "NOT" /* Not */,
    \u041A\u0410\u041A: "AS" /* As */,
    \u041B\u0415\u0412\u041E\u0415: "LEFT" /* Left */,
    \u041F\u0420\u0410\u0412\u041E\u0415: "RIGHT" /* Right */,
    \u041F\u041E\u041B\u041D\u041E\u0415: "FULL" /* Full */,
    \u0412\u041D\u0423\u0422\u0420\u0415\u041D\u041D\u0415\u0415: "INNER" /* Inner */,
    \u0412\u041D\u0415\u0428\u041D\u0415\u0415: "OUTER" /* Outer */,
    \u0421\u041E\u0415\u0414\u0418\u041D\u0415\u041D\u0418\u0415: "JOIN" /* Join */,
    \u041F\u041E: "ON" /* On */,
    \u0421\u0413\u0420\u0423\u041F\u041F\u0418\u0420\u041E\u0412\u0410\u0422\u042C: "GROUP" /* Group */,
    \u0423\u041F\u041E\u0420\u042F\u0414\u041E\u0427\u0418\u0422\u042C: "ORDER" /* Order */,
    \u0418\u0422\u041E\u0413\u0418: "TOTALS" /* Totals */,
    \u041E\u0411\u042A\u0415\u0414\u0418\u041D\u0418\u0422\u042C: "UNION" /* Union */,
    \u0412\u0421\u0415: "ALL" /* All */,
    \u0420\u0410\u0417\u0420\u0415\u0428\u0415\u041D\u041D\u042B\u0415: "ALLOWED" /* Allowed */,
    \u0420\u0410\u0417\u041B\u0418\u0427\u041D\u042B\u0415: "DISTINCT" /* Distinct */,
    \u041F\u0415\u0420\u0412\u042B\u0415: "TOP" /* Top */,
    "\u0414\u041B\u042F \u0418\u0417\u041C\u0415\u041D\u0415\u041D\u0418\u042F": "FOR UPDATE" /* ForUpdate */,
    \u041F\u041E\u041C\u0415\u0421\u0422\u0418\u0422\u042C: "INTO" /* Into */,
    \u0423\u041D\u0418\u0427\u0422\u041E\u0416\u0418\u0422\u042C: "DROP" /* Drop */,
    \u0418\u041D\u0414\u0415\u041A\u0421\u0418\u0420\u041E\u0412\u0410\u0422\u042C: "INDEX" /* Index */,
    \u0418\u041C\u0415\u042E\u0429\u0418\u0415: "HAVING" /* Having */,
    \u0410\u0412\u0422\u041E\u0423\u041F\u041E\u0420\u042F\u0414\u041E\u0427\u0418\u0412\u0410\u041D\u0418\u0415: "AUTOORDER" /* Autoorder */,
    // Russian aggregate functions
    \u0421\u0423\u041C\u041C\u0410: "SUM" /* Sum */,
    \u041A\u041E\u041B\u0418\u0427\u0415\u0421\u0422\u0412\u041E: "COUNT" /* Count */,
    \u041C\u0410\u041A\u0421\u0418\u041C\u0423\u041C: "MAX" /* Max */,
    \u041C\u0418\u041D\u0418\u041C\u0423\u041C: "MIN" /* Min */,
    \u0421\u0420\u0415\u0414\u041D\u0415\u0415: "AVG" /* Avg */,
    // Russian conditionals, literals and operators
    \u0412\u042B\u0411\u041E\u0420: "CASE" /* Case */,
    \u041A\u041E\u0413\u0414\u0410: "WHEN" /* When */,
    \u0422\u041E\u0413\u0414\u0410: "THEN" /* Then */,
    \u0418\u041D\u0410\u0427\u0415: "ELSE" /* Else */,
    \u041A\u041E\u041D\u0415\u0426: "END" /* End */,
    \u041C\u0415\u0416\u0414\u0423: "BETWEEN" /* Between */,
    \u0412: "IN" /* In */,
    \u0415\u0421\u0422\u042C: "IS" /* Is */,
    \u0418\u0421\u0422\u0418\u041D\u0410: "TRUE" /* True */,
    \u041B\u041E\u0416\u042C: "FALSE" /* False */,
    \u041D\u0415\u041E\u041F\u0420\u0415\u0414\u0415\u041B\u0415\u041D\u041E: "UNDEFINED" /* Undefined */,
    \u041F\u041E\u0414\u041E\u0411\u041D\u041E: "LIKE" /* Like */,
    \u0421\u041F\u0415\u0426\u0421\u0418\u041C\u0412\u041E\u041B: "ESCAPE" /* Escape */,
    \u0421\u0421\u042B\u041B\u041A\u0410: "REFS" /* Refs */,
    \u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C: "CAST" /* Cast */,
    \u0412\u041E\u0417\u0420: "ASC" /* Asc */,
    \u0423\u0411\u042B\u0412: "DESC" /* Desc */,
    \u0418\u0415\u0420\u0410\u0420\u0425\u0418\u042F: "HIERARCHY" /* Hierarchy */,
    \u0418\u0415\u0420\u0410\u0420\u0425\u0418\u0418: "HIERARCHY" /* Hierarchy */,
    \u0422\u041E\u041B\u042C\u041A\u041E: "ONLY" /* Only */,
    // English primary keywords
    SELECT: "SELECT" /* Select */,
    FROM: "FROM" /* From */,
    WHERE: "WHERE" /* Where */,
    AND: "AND" /* And */,
    OR: "OR" /* Or */,
    NOT: "NOT" /* Not */,
    AS: "AS" /* As */,
    LEFT: "LEFT" /* Left */,
    RIGHT: "RIGHT" /* Right */,
    FULL: "FULL" /* Full */,
    INNER: "INNER" /* Inner */,
    OUTER: "OUTER" /* Outer */,
    JOIN: "JOIN" /* Join */,
    ON: "ON" /* On */,
    BY: "BY" /* By */,
    GROUP: "GROUP" /* Group */,
    ORDER: "ORDER" /* Order */,
    TOTALS: "TOTALS" /* Totals */,
    UNION: "UNION" /* Union */,
    ALL: "ALL" /* All */,
    ALLOWED: "ALLOWED" /* Allowed */,
    DISTINCT: "DISTINCT" /* Distinct */,
    TOP: "TOP" /* Top */,
    "FOR UPDATE": "FOR UPDATE" /* ForUpdate */,
    INTO: "INTO" /* Into */,
    PUT: "INTO" /* Into */,
    DROP: "DROP" /* Drop */,
    INDEX: "INDEX" /* Index */,
    HAVING: "HAVING" /* Having */,
    AUTOORDER: "AUTOORDER" /* Autoorder */,
    // English aggregate functions
    SUM: "SUM" /* Sum */,
    COUNT: "COUNT" /* Count */,
    MAX: "MAX" /* Max */,
    MIN: "MIN" /* Min */,
    AVG: "AVG" /* Avg */,
    // English conditionals, literals and operators
    CASE: "CASE" /* Case */,
    WHEN: "WHEN" /* When */,
    THEN: "THEN" /* Then */,
    ELSE: "ELSE" /* Else */,
    END: "END" /* End */,
    BETWEEN: "BETWEEN" /* Between */,
    IN: "IN" /* In */,
    IS: "IS" /* Is */,
    NULL: "NULL" /* Null */,
    TRUE: "TRUE" /* True */,
    FALSE: "FALSE" /* False */,
    UNDEFINED: "UNDEFINED" /* Undefined */,
    LIKE: "LIKE" /* Like */,
    ESCAPE: "ESCAPE" /* Escape */,
    REFS: "REFS" /* Refs */,
    CAST: "CAST" /* Cast */,
    ASC: "ASC" /* Asc */,
    DESC: "DESC" /* Desc */,
    HIERARCHY: "HIERARCHY" /* Hierarchy */,
    ONLY: "ONLY" /* Only */
  };
  function getCanonicalKeyword(wordOrPhrase) {
    return KEYWORD_CANONICAL_MAP[wordOrPhrase.toUpperCase().trim()];
  }

  // vendor/cdt41-query-builder/sdbl/sdblTokenizer.ts
  var IDENT_START_RE = /^[A-Za-zА-Яа-яЁё_]$/;
  var IDENT_PART_RE = /^[A-Za-zА-Яа-яЁё0-9_]$/;
  function tokenizeSdbl(text, options) {
    const includeEof = options?.includeEof === true;
    const includeComments = options?.includeComments !== false;
    const tokens = [];
    const len = text.length;
    let offset = 0;
    let line = 1;
    let column = 1;
    function peek(n = 0) {
      const idx = offset + n;
      return idx < len ? text[idx] : "";
    }
    function advance() {
      const char = text[offset++];
      if (char === "\r") {
        if (offset < len && text[offset] === "\n") {
          offset++;
        }
        line++;
        column = 1;
      } else if (char === "\n") {
        line++;
        column = 1;
      } else {
        column++;
      }
      return char;
    }
    function isWhitespace(ch) {
      return ch === " " || ch === "	" || ch === "\r" || ch === "\n";
    }
    function isDigit(ch) {
      return ch >= "0" && ch <= "9";
    }
    while (offset < len) {
      const ch = peek();
      if (isWhitespace(ch)) {
        advance();
        continue;
      }
      const startOffset = offset;
      const startLine = line;
      const startColumn = column;
      if (ch === "/" && peek(1) === "/") {
        advance();
        advance();
        const commentContentStart = offset;
        while (offset < len && peek() !== "\r" && peek() !== "\n") {
          advance();
        }
        const raw = text.slice(startOffset, offset);
        const value = text.slice(commentContentStart, offset);
        if (includeComments) {
          tokens.push({
            type: "Comment" /* Comment */,
            value,
            raw,
            line: startLine,
            column: startColumn,
            offset: startOffset
          });
        }
        continue;
      }
      if (ch === '"') {
        advance();
        let value = "";
        let closed = false;
        while (offset < len) {
          const nextChar = peek();
          if (nextChar === '"') {
            if (peek(1) === '"') {
              advance();
              advance();
              value += '"';
            } else {
              advance();
              closed = true;
              break;
            }
          } else {
            value += advance();
          }
        }
        if (!closed) {
          const error = new Error(`\u041D\u0435 \u0437\u0430\u043A\u0440\u044B\u0442\u0430 \u0441\u0442\u0440\u043E\u043A\u0430. \u041F\u043E\u043B\u0443\u0447\u0435\u043D\u043E \xAB"\xBB, \u0441\u0442\u0440\u043E\u043A\u0430 ${startLine}, \u043A\u043E\u043B\u043E\u043D\u043A\u0430 ${startColumn}`);
          error.sdblParse = true;
          error.sdblLine = startLine;
          error.sdblColumn = startColumn;
          error.sdblLength = 1;
          throw error;
        }
        const raw = text.slice(startOffset, offset);
        tokens.push({
          type: "StringLiteral" /* StringLiteral */,
          value,
          raw,
          line: startLine,
          column: startColumn,
          offset: startOffset
        });
        continue;
      }
      if (ch === "&") {
        if (IDENT_START_RE.test(peek(1))) {
          advance();
          const paramNameStart = offset;
          while (offset < len && IDENT_PART_RE.test(peek())) {
            advance();
          }
          const raw = text.slice(startOffset, offset);
          const value = text.slice(paramNameStart, offset);
          tokens.push({
            type: "Parameter" /* Parameter */,
            value,
            raw,
            line: startLine,
            column: startColumn,
            offset: startOffset
          });
          continue;
        }
        const op = advance();
        tokens.push({
          type: "Operator" /* Operator */,
          value: op,
          raw: op,
          line: startLine,
          column: startColumn,
          offset: startOffset
        });
        continue;
      }
      if (isDigit(ch)) {
        while (offset < len && isDigit(peek())) {
          advance();
        }
        if (peek() === "." && !IDENT_START_RE.test(peek(1))) {
          advance();
          while (offset < len && isDigit(peek())) {
            advance();
          }
        }
        const raw = text.slice(startOffset, offset);
        tokens.push({
          type: "NumberLiteral" /* NumberLiteral */,
          value: raw,
          raw,
          line: startLine,
          column: startColumn,
          offset: startOffset
        });
        continue;
      }
      if (IDENT_START_RE.test(ch)) {
        while (offset < len && IDENT_PART_RE.test(peek())) {
          advance();
        }
        const firstWord = text.slice(startOffset, offset);
        const upperFirstWord = firstWord.toUpperCase();
        if (upperFirstWord === "\u0414\u041B\u042F") {
          const savedOffset = offset;
          const savedLine = line;
          const savedColumn = column;
          while (offset < len && isWhitespace(peek())) {
            advance();
          }
          if (offset < len && IDENT_START_RE.test(peek())) {
            const secondStart = offset;
            while (offset < len && IDENT_PART_RE.test(peek())) {
              advance();
            }
            const secondWord = text.slice(secondStart, offset).toUpperCase();
            if (secondWord === "\u0418\u0417\u041C\u0415\u041D\u0415\u041D\u0418\u042F") {
              const raw = text.slice(startOffset, offset);
              tokens.push({
                type: "Keyword" /* Keyword */,
                value: "FOR UPDATE" /* ForUpdate */,
                raw,
                line: startLine,
                column: startColumn,
                offset: startOffset
              });
              continue;
            }
          }
          offset = savedOffset;
          line = savedLine;
          column = savedColumn;
        }
        if (upperFirstWord === "FOR") {
          const savedOffset = offset;
          const savedLine = line;
          const savedColumn = column;
          while (offset < len && isWhitespace(peek())) {
            advance();
          }
          if (offset < len && IDENT_START_RE.test(peek())) {
            const secondStart = offset;
            while (offset < len && IDENT_PART_RE.test(peek())) {
              advance();
            }
            const secondWord = text.slice(secondStart, offset).toUpperCase();
            if (secondWord === "UPDATE") {
              const raw = text.slice(startOffset, offset);
              tokens.push({
                type: "Keyword" /* Keyword */,
                value: "FOR UPDATE" /* ForUpdate */,
                raw,
                line: startLine,
                column: startColumn,
                offset: startOffset
              });
              continue;
            }
          }
          offset = savedOffset;
          line = savedLine;
          column = savedColumn;
        }
        const canonical = getCanonicalKeyword(upperFirstWord);
        if (canonical) {
          tokens.push({
            type: "Keyword" /* Keyword */,
            value: canonical,
            raw: firstWord,
            line: startLine,
            column: startColumn,
            offset: startOffset
          });
        } else {
          tokens.push({
            type: "Identifier" /* Identifier */,
            value: firstWord,
            raw: firstWord,
            line: startLine,
            column: startColumn,
            offset: startOffset
          });
        }
        continue;
      }
      if (ch === "<") {
        advance();
        if (peek() === ">") {
          advance();
          tokens.push({
            type: "Operator" /* Operator */,
            value: "<>",
            raw: "<>",
            line: startLine,
            column: startColumn,
            offset: startOffset
          });
          continue;
        }
        if (peek() === "=") {
          advance();
          tokens.push({
            type: "Operator" /* Operator */,
            value: "<=",
            raw: "<=",
            line: startLine,
            column: startColumn,
            offset: startOffset
          });
          continue;
        }
        tokens.push({
          type: "Operator" /* Operator */,
          value: "<",
          raw: "<",
          line: startLine,
          column: startColumn,
          offset: startOffset
        });
        continue;
      }
      if (ch === ">") {
        advance();
        if (peek() === "=") {
          advance();
          tokens.push({
            type: "Operator" /* Operator */,
            value: ">=",
            raw: ">=",
            line: startLine,
            column: startColumn,
            offset: startOffset
          });
          continue;
        }
        tokens.push({
          type: "Operator" /* Operator */,
          value: ">",
          raw: ">",
          line: startLine,
          column: startColumn,
          offset: startOffset
        });
        continue;
      }
      if (ch === "!" && peek(1) === "=") {
        advance();
        advance();
        tokens.push({
          type: "Operator" /* Operator */,
          value: "<>",
          raw: "!=",
          line: startLine,
          column: startColumn,
          offset: startOffset
        });
        continue;
      }
      if (ch === "=") {
        advance();
        tokens.push({
          type: "Operator" /* Operator */,
          value: "=",
          raw: "=",
          line: startLine,
          column: startColumn,
          offset: startOffset
        });
        continue;
      }
      if (ch === "+" || ch === "-" || ch === "*" || ch === "/") {
        advance();
        tokens.push({
          type: "Operator" /* Operator */,
          value: ch,
          raw: ch,
          line: startLine,
          column: startColumn,
          offset: startOffset
        });
        continue;
      }
      if (ch === "," || ch === "." || ch === ";" || ch === "(" || ch === ")") {
        advance();
        tokens.push({
          type: "Symbol" /* Symbol */,
          value: ch,
          raw: ch,
          line: startLine,
          column: startColumn,
          offset: startOffset
        });
        continue;
      }
      advance();
      tokens.push({
        type: "Symbol" /* Symbol */,
        value: ch,
        raw: ch,
        line: startLine,
        column: startColumn,
        offset: startOffset
      });
    }
    if (includeEof) {
      tokens.push({
        type: "EOF" /* EOF */,
        value: "",
        raw: "",
        line,
        column,
        offset
      });
    }
    return tokens;
  }

  // vendor/cdt41-query-builder/sdbl/sdblAstVisitor.ts
  function assertNever(x) {
    const node = x;
    throw new Error(`Unhandled AST node type: ${node?.type}`);
  }
  function traverseExpression(expr, visitor) {
    if (!expr || typeof expr !== "object") {
      return;
    }
    visitor.enter?.(expr);
    switch (expr.type) {
      case "Tuple":
        expr.items.forEach((x) => traverseExpression(x, visitor));
        break;
      case "TableProjection":
        expr.fields.forEach((f) => {
          if (typeof f.expression !== "string") traverseExpression(f.expression, visitor);
        });
        traverseExpression(expr.expression, visitor);
        break;
      case "AnnotatedExpression":
      case "MemberAccess":
        traverseExpression(expr.expression, visitor);
        break;
      case "Identifier":
      case "CompoundIdentifier":
      case "Literal":
      case "Parameter":
      case "RawExpression":
        break;
      case "FunctionCall":
        if (expr.expression) {
          traverseExpression(expr.expression, visitor);
        }
        if (expr.args && Array.isArray(expr.args)) {
          for (const arg of expr.args) {
            traverseExpression(arg, visitor);
          }
        }
        break;
      case "Aggregate":
        if (expr.expression) {
          traverseExpression(expr.expression, visitor);
        }
        break;
      case "CaseWhen":
        if (expr.cases && Array.isArray(expr.cases)) {
          for (const c of expr.cases) {
            if (c.when) {
              traverseExpression(c.when, visitor);
            }
            if (c.then) {
              traverseExpression(c.then, visitor);
            }
          }
        }
        if (expr.else) {
          traverseExpression(expr.else, visitor);
        }
        break;
      case "BinaryOp":
        if (expr.left) {
          traverseExpression(expr.left, visitor);
        }
        if (expr.right) {
          traverseExpression(expr.right, visitor);
        }
        break;
      case "UnaryOp":
        if (expr.operand) {
          traverseExpression(expr.operand, visitor);
        }
        break;
      case "In":
        if (expr.expression) {
          traverseExpression(expr.expression, visitor);
        }
        if (Array.isArray(expr.values)) {
          for (const val of expr.values) {
            traverseExpression(val, visitor);
          }
        } else if (expr.values && typeof expr.values === "object" && expr.values.type === "Select") {
          const subquery = expr.values;
          visitor.enterSubquery?.(subquery);
          if (visitor.traverseSubqueries) {
            traverseSelectStatement(subquery, visitor);
          }
        }
        break;
      case "Between":
        if (expr.expression) {
          traverseExpression(expr.expression, visitor);
        }
        if (expr.from) {
          traverseExpression(expr.from, visitor);
        }
        if (expr.to) {
          traverseExpression(expr.to, visitor);
        }
        break;
      case "Like":
        if (expr.expression) {
          traverseExpression(expr.expression, visitor);
        }
        if (expr.pattern) {
          traverseExpression(expr.pattern, visitor);
        }
        if (expr.escape) {
          traverseExpression(expr.escape, visitor);
        }
        break;
      default:
        assertNever(expr);
    }
    visitor.leave?.(expr);
  }
  function transformExpression(expr, transformer) {
    if (!expr || typeof expr !== "object") {
      return expr;
    }
    const custom = transformer(expr);
    const current = custom !== void 0 ? custom : expr;
    switch (current.type) {
      case "Tuple":
        return { ...current, items: current.items.map((x) => transformExpression(x, transformer)) };
      case "TableProjection":
        return { ...current, expression: transformExpression(current.expression, transformer), fields: current.fields.map((f) => ({ ...f, expression: typeof f.expression === "string" ? f.expression : transformExpression(f.expression, transformer) })) };
      case "AnnotatedExpression":
      case "MemberAccess":
        return { ...current, expression: transformExpression(current.expression, transformer) };
      case "Identifier":
      case "CompoundIdentifier":
      case "Literal":
      case "Parameter":
      case "RawExpression":
        return current;
      case "FunctionCall": {
        const targetExpr = current.expression;
        const newExpression = targetExpr ? transformExpression(targetExpr, transformer) : void 0;
        const newArgs = current.args ? current.args.map((a) => transformExpression(a, transformer)) : [];
        return {
          ...current,
          ...newExpression ? { expression: newExpression } : {},
          args: newArgs
        };
      }
      case "Aggregate": {
        return {
          ...current,
          expression: transformExpression(current.expression, transformer)
        };
      }
      case "CaseWhen": {
        const newCases = current.cases ? current.cases.map((c) => ({
          when: transformExpression(c.when, transformer),
          then: transformExpression(c.then, transformer)
        })) : [];
        const newElse = current.else ? transformExpression(current.else, transformer) : void 0;
        return {
          ...current,
          cases: newCases,
          else: newElse
        };
      }
      case "BinaryOp": {
        return {
          ...current,
          left: transformExpression(current.left, transformer),
          right: transformExpression(current.right, transformer)
        };
      }
      case "UnaryOp": {
        return {
          ...current,
          operand: transformExpression(current.operand, transformer)
        };
      }
      case "In": {
        const newExpr = transformExpression(current.expression, transformer);
        let newValues = current.values;
        if (Array.isArray(current.values)) {
          newValues = current.values.map((v) => transformExpression(v, transformer));
        }
        return {
          ...current,
          expression: newExpr,
          values: newValues
        };
      }
      case "Between": {
        return {
          ...current,
          expression: transformExpression(current.expression, transformer),
          from: transformExpression(current.from, transformer),
          to: transformExpression(current.to, transformer)
        };
      }
      case "Like": {
        return {
          ...current,
          expression: transformExpression(current.expression, transformer),
          pattern: transformExpression(current.pattern, transformer),
          escape: current.escape ? transformExpression(current.escape, transformer) : void 0
        };
      }
      default:
        return assertNever(current);
    }
  }
  function replaceAliasInExpression(expr, oldAlias, newAlias) {
    return transformExpression(expr, (node) => {
      if (node.type === "CompoundIdentifier" && node.parts && node.parts.length > 0) {
        if (node.parts[0] === oldAlias) {
          return {
            ...node,
            parts: [newAlias, ...node.parts.slice(1)]
          };
        }
      }
      if (node.type === "Identifier") {
        if (node.name === oldAlias) {
          return {
            ...node,
            name: newAlias
          };
        }
      }
      if (node.type === "RawExpression") {
        return {
          ...node,
          raw: replaceAliasInRawString(node.raw, oldAlias, newAlias)
        };
      }
      return void 0;
    });
  }
  function replaceAliasInRawString(raw, oldAlias, newAlias) {
    if (!raw || typeof raw !== "string") {
      return raw;
    }
    let result = "";
    let inString = false;
    let i = 0;
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === '"') {
        if (inString && i + 1 < raw.length && raw[i + 1] === '"') {
          result += '""';
          i += 2;
          continue;
        }
        inString = !inString;
        result += ch;
        i++;
        continue;
      }
      if (!inString) {
        const isParam = i > 0 && raw[i - 1] === "&";
        const isSubProperty = i > 0 && raw[i - 1] === ".";
        const isWordStart = i === 0 || /[^a-zA-Z0-9_а-яА-ЯёЁ]/.test(raw[i - 1]);
        const nextIdx = i + oldAlias.length;
        const isQualifier = nextIdx < raw.length && raw[nextIdx] === "." && (nextIdx + 1 >= raw.length || /[a-zA-Z0-9_а-яА-ЯёЁ*]/.test(raw[nextIdx + 1]));
        const isExactWord = nextIdx >= raw.length || /[^a-zA-Z0-9_а-яА-ЯёЁ]/.test(raw[nextIdx]);
        if (!isParam && !isSubProperty && isWordStart && raw.substring(i, nextIdx) === oldAlias) {
          if (isQualifier || isExactWord && i === 0 && nextIdx === raw.length) {
            result += newAlias;
            i = nextIdx;
            continue;
          }
        }
      }
      result += ch;
      i++;
    }
    return result;
  }
  function extractParametersFromRawString(raw) {
    if (!raw || typeof raw !== "string") {
      return [];
    }
    const result = /* @__PURE__ */ new Set();
    let inString = false;
    let i = 0;
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === '"') {
        if (inString && i + 1 < raw.length && raw[i + 1] === '"') {
          i += 2;
          continue;
        }
        inString = !inString;
        i++;
        continue;
      }
      if (!inString && ch === "&") {
        let j = i + 1;
        while (j < raw.length && /[a-zA-Z0-9_а-яА-ЯёЁ]/.test(raw[j])) {
          j++;
        }
        if (j > i + 1) {
          result.add(raw.substring(i + 1, j));
          i = j;
          continue;
        }
      }
      i++;
    }
    return Array.from(result);
  }
  function traverseTableSource(source, visitor) {
    if (!source) {
      return;
    }
    if (source.type === "JoinedTable") {
      traverseSelectStatement({ type: "Select", fields: [], from: source.clauses }, visitor);
    } else if (source.type === "Table" && source.name.startsWith("&")) {
      visitor.enter?.({ type: "Parameter", name: source.name.slice(1) });
    } else if (source.type === "Table" && source.params) {
      for (const param of source.params) {
        traverseExpression(param, visitor);
      }
    } else if (source.type === "Subquery" && source.query) {
      visitor.enterSubquery?.(source.query);
      traverseSelectStatement(source.query, visitor);
    }
  }
  function traverseSelectStatement(stmt, visitor) {
    if (!stmt || typeof stmt !== "object") {
      return;
    }
    if (typeof stmt.top === "string" && stmt.top.startsWith("&")) visitor.enter?.({ type: "Parameter", name: stmt.top.slice(1) });
    stmt.extensions?.forEach((x) => visitor.enter?.({ type: "RawExpression", raw: x.raw }));
    stmt.fields?.forEach((f) => {
      if (typeof f.expression === "string") {
        visitor.enter?.({ type: "RawExpression", raw: f.expression });
      } else if (f.expression) {
        traverseExpression(f.expression, visitor);
      } else if (f.raw) {
        visitor.enter?.({ type: "RawExpression", raw: f.raw });
      }
    });
    stmt.from?.forEach((fc) => {
      traverseTableSource(fc.source, visitor);
      fc.joins?.forEach((j) => {
        traverseTableSource(j.source, visitor);
        if (typeof j.on === "string") {
          visitor.enter?.({ type: "RawExpression", raw: j.on });
        } else if (j.on) {
          traverseExpression(j.on, visitor);
        }
      });
    });
    if (typeof stmt.where === "string") {
      visitor.enter?.({ type: "RawExpression", raw: stmt.where });
    } else if (stmt.where) {
      traverseExpression(stmt.where, visitor);
    }
    stmt.groupBy?.forEach((g) => traverseExpression(g, visitor));
    if (typeof stmt.having === "string") {
      visitor.enter?.({ type: "RawExpression", raw: stmt.having });
    } else if (stmt.having) {
      traverseExpression(stmt.having, visitor);
    }
    stmt.unions?.forEach((u) => {
      visitor.enterSubquery?.(u.statement);
      traverseSelectStatement(u.statement, visitor);
    });
    stmt.orderBy?.forEach((o) => {
      if (o.expression) {
        traverseExpression(o.expression, visitor);
      }
    });
    if (stmt.totals) {
      stmt.totals.fields?.forEach((f) => {
        if (f.expression) {
          traverseExpression(f.expression, visitor);
        }
      });
      stmt.totals.by?.forEach((b) => {
        if (b.expression) {
          traverseExpression(b.expression, visitor);
        }
        if (b.periodDefinition?.from) {
          traverseExpression(b.periodDefinition.from, visitor);
        }
        if (b.periodDefinition?.to) {
          traverseExpression(b.periodDefinition.to, visitor);
        }
      });
    }
  }
  function isAggregateExpression(expr) {
    let hasAggregate = false;
    traverseExpression(expr, {
      enter: (node) => {
        if (node.type === "Aggregate") {
          hasAggregate = true;
        }
      }
    });
    return hasAggregate;
  }
  function extractParametersFromExpression(expr) {
    const params = /* @__PURE__ */ new Set();
    const visitor = {
      traverseSubqueries: true,
      enter: (node) => {
        if (node.type === "Parameter" && node.name) {
          params.add(node.name);
        } else if (node.type === "RawExpression" && node.raw) {
          for (const p of extractParametersFromRawString(node.raw)) {
            params.add(p);
          }
        }
      }
    };
    traverseExpression(expr, visitor);
    return Array.from(params).sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
  }
  function extractParametersFromPackage(pkg) {
    const params = /* @__PURE__ */ new Set();
    const visitor = {
      traverseSubqueries: true,
      enter: (node) => {
        if (node.type === "Parameter" && node.name) {
          params.add(node.name);
        } else if (node.type === "RawExpression" && node.raw) {
          for (const p of extractParametersFromRawString(node.raw)) {
            params.add(p);
          }
        }
      }
    };
    for (const q of pkg.queries) {
      if (q.type === "Select") {
        traverseSelectStatement(q, visitor);
      }
    }
    return Array.from(params).sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
  }
  function getTableKey(source, alias) {
    if (alias && alias.trim().length > 0) {
      return alias.trim();
    }
    if (source && source.type === "Table" && source.name) {
      return source.name;
    }
    return "";
  }
  function getAllTablesFromClauses(from) {
    if (!from || !Array.isArray(from)) {
      return [];
    }
    const result = [];
    const seen = /* @__PURE__ */ new Set();
    for (const fc of from) {
      const rootKey = getTableKey(fc.source, fc.alias);
      if (rootKey && !seen.has(rootKey)) {
        seen.add(rootKey);
        result.push({ source: fc.source, alias: fc.alias, key: rootKey });
      }
      if (fc.joins && Array.isArray(fc.joins)) {
        for (const jn of fc.joins) {
          const jnKey = getTableKey(jn.source, jn.alias);
          if (jnKey && !seen.has(jnKey)) {
            seen.add(jnKey);
            result.push({ source: jn.source, alias: jn.alias, key: jnKey });
          }
        }
      }
    }
    return result;
  }
  function normalizeFromClauses(from) {
    if (from?.some((c) => c.source.type === "JoinedTable" || c.joins?.some((j) => j.source.type === "JoinedTable" || j.optional))) return from;
    if (!from || !Array.isArray(from) || from.length === 0) {
      return [];
    }
    const tablesMap = /* @__PURE__ */ new Map();
    const tableOrder = [];
    const rawJoins = [];
    let orderCounter = 0;
    const registerTable = (source, alias) => {
      const key = getTableKey(source, alias);
      if (!key) {
        return;
      }
      if (!tablesMap.has(key)) {
        tablesMap.set(key, {
          key,
          source,
          alias,
          identKeys: getTableIdentKeys(source, alias),
          order: orderCounter++
        });
        tableOrder.push(key);
      } else {
        const existing = tablesMap.get(key);
        if (source.type === "Table" && source.params && source.params.length > 0) {
          existing.source = source;
        }
        if (alias && !existing.alias) {
          existing.alias = alias;
        }
      }
    };
    for (const fc of from) {
      registerTable(fc.source, fc.alias);
      const fcKey = getTableKey(fc.source, fc.alias);
      if (fc.joins && Array.isArray(fc.joins)) {
        for (const jn of fc.joins) {
          registerTable(jn.source, jn.alias);
          rawJoins.push({
            jn,
            t1Ident: jn.t1,
            defaultT1Key: fcKey
          });
        }
      }
    }
    if (rawJoins.length === 0) {
      return tableOrder.map((key) => {
        const t = tablesMap.get(key);
        return { source: t.source, alias: t.alias };
      });
    }
    const findTableKeyByIdent = (ident) => {
      if (!ident) {
        return void 0;
      }
      const norm = ident.trim().toLowerCase();
      for (const key of tableOrder) {
        const t = tablesMap.get(key);
        if (t.identKeys.has(norm)) {
          return key;
        }
      }
      return void 0;
    };
    const resolvedJoins = [];
    const joinedTables = /* @__PURE__ */ new Set();
    for (const rj of rawJoins) {
      const t2Key = getTableKey(rj.jn.source, rj.jn.alias);
      const t1Key = (rj.t1Ident ? findTableKeyByIdent(rj.t1Ident) : void 0) || rj.defaultT1Key;
      if (t1Key && t2Key && t1Key !== t2Key) {
        resolvedJoins.push({
          t1Key,
          t2Key,
          joinClause: rj.jn
        });
        joinedTables.add(t2Key);
      } else if (t1Key && t2Key) {
        resolvedJoins.push({
          t1Key,
          t2Key,
          joinClause: rj.jn
        });
      }
    }
    const normalized = [];
    const processedTables = /* @__PURE__ */ new Set();
    const remainingJoins = [...resolvedJoins];
    for (const rootKey of tableOrder) {
      if (joinedTables.has(rootKey)) {
        continue;
      }
      if (processedTables.has(rootKey)) {
        continue;
      }
      const rootTable = tablesMap.get(rootKey);
      processedTables.add(rootKey);
      const inTree = /* @__PURE__ */ new Set([rootKey]);
      const treeJoins = [];
      let progress = true;
      while (remainingJoins.length > 0 && progress) {
        progress = false;
        for (let i = 0; i < remainingJoins.length; i++) {
          const j = remainingJoins[i];
          if (inTree.has(j.t1Key)) {
            treeJoins.push(j.joinClause);
            inTree.add(j.t2Key);
            processedTables.add(j.t2Key);
            remainingJoins.splice(i, 1);
            progress = true;
            break;
          }
        }
      }
      const initialClause = {
        source: rootTable.source,
        alias: rootTable.alias,
        joins: treeJoins.length > 0 ? treeJoins : void 0
      };
      normalized.push(normalizeSingleFromClause(initialClause));
    }
    for (const rj of remainingJoins) {
      if (!processedTables.has(rj.t2Key)) {
        processedTables.add(rj.t2Key);
        const t = tablesMap.get(rj.t2Key);
        normalized.push({ source: t.source, alias: t.alias });
      }
    }
    return normalized;
  }
  function getTableIdentKeys(source, alias) {
    const set = /* @__PURE__ */ new Set();
    if (alias && alias.trim()) {
      set.add(alias.trim().toLowerCase());
    }
    if (source.type === "Table" && source.name) {
      const rawName = source.name.trim();
      set.add(rawName.toLowerCase());
      const dotIdx = rawName.indexOf(".");
      if (dotIdx !== -1) {
        set.add(rawName.substring(dotIdx + 1).toLowerCase());
      }
    }
    return set;
  }
  function getTableKeysFromExpression(expr) {
    const keys = /* @__PURE__ */ new Set();
    if (!expr) {
      return keys;
    }
    if (typeof expr === "string") {
      const matches = expr.matchAll(/\b([a-zA-Z0-9_а-яА-ЯёЁ]+)\.[a-zA-Z0-9_а-яА-ЯёЁ]+/g);
      for (const m of matches) {
        keys.add(m[1].toLowerCase());
      }
      return keys;
    }
    traverseExpression(expr, {
      enter: (node) => {
        if (node.type === "CompoundIdentifier" && node.parts && node.parts.length > 1) {
          keys.add(node.parts[0].toLowerCase());
        } else if (node.type === "RawExpression" && node.raw) {
          const matches = node.raw.matchAll(/\b([a-zA-Z0-9_а-яА-ЯёЁ]+)\.[a-zA-Z0-9_а-яА-ЯёЁ]+/g);
          for (const m of matches) {
            keys.add(m[1].toLowerCase());
          }
        }
      }
    });
    return keys;
  }
  function normalizeSingleFromClause(fc) {
    if (!fc.joins || fc.joins.length === 0) {
      return fc;
    }
    const hasRightJoin = fc.joins.some((j) => j.joinType === "Right");
    if (!hasRightJoin) {
      return fc;
    }
    const allRightJoins = fc.joins.every((j) => j.joinType === "Right");
    if (!allRightJoins) {
      return fc;
    }
    const tables = [
      {
        source: fc.source,
        alias: fc.alias,
        keys: getTableIdentKeys(fc.source, fc.alias)
      }
    ];
    for (const j of fc.joins) {
      tables.push({
        source: j.source,
        alias: j.alias,
        keys: getTableIdentKeys(j.source, j.alias)
      });
    }
    const inScope = /* @__PURE__ */ new Set();
    for (const k of tables[tables.length - 1].keys) {
      inScope.add(k);
    }
    for (let i = fc.joins.length - 1; i >= 0; i--) {
      const targetTable = tables[i];
      for (const k of targetTable.keys) {
        inScope.add(k);
      }
      const condRefs = getTableKeysFromExpression(fc.joins[i].on);
      for (const ref of condRefs) {
        if (!inScope.has(ref)) {
          return fc;
        }
      }
    }
    const root = tables[tables.length - 1];
    const newJoins = [];
    for (let i = fc.joins.length - 1; i >= 0; i--) {
      const targetTable = tables[i];
      newJoins.push({
        joinType: "Left",
        source: targetTable.source,
        alias: targetTable.alias,
        on: fc.joins[i].on
      });
    }
    return {
      source: root.source,
      alias: root.alias,
      joins: newJoins
    };
  }
  function hasRuntimeColumns(stmt) {
    return stmt.fields.some((f) => typeof f.expression === "string" ? /^%[\p{L}\p{N}_]+%?$/u.test(f.expression.trim()) : f.expression.type === "RawExpression" && /^%[\p{L}\p{N}_]+%?$/u.test(f.expression.raw.trim()));
  }

  // vendor/cdt41-query-builder/sdbl/sdblAstEquivalence.ts
  function semanticAst(value) {
    if (Array.isArray(value)) return value.map(semanticAst);
    if (!value || typeof value !== "object") return value;
    if (value.type === "Literal") {
      return {
        type: "Literal",
        valueType: value.valueType,
        value: value.valueType === "null" && /^(UNDEFINED|НЕОПРЕДЕЛЕНО)$/i.test(value.raw || "") ? { undefined: true } : value.value ?? null,
        omitted: value.raw === "" ? true : void 0
      };
    }
    const result = {};
    for (const key of Object.keys(value).sort()) {
      if (key.startsWith("_") || ["whereConditions", "havingConditions", "t1", "isCustom", "isVirtual"].includes(key) || key === "raw" && (value.type === "Literal" || !value.type && "expression" in value)) continue;
      if (Array.isArray(value[key]) && !value[key].length && ["from", "joins", "groupBy", "unions", "orderBy", "indexBy", "forUpdateTables", "extensions"].includes(key)) continue;
      if (value[key] === false && ["allowed", "distinct", "forUpdate", "autoOrder", "optional", "optionalEnd", "inHierarchy"].includes(key)) continue;
      if (value[key] !== void 0) result[key] = semanticAst(value[key]);
    }
    if (result.type === "FunctionCall" && /^(CAST|ВЫРАЗИТЬ)$/i.test(result.name)) result.name = "CAST";
    if (["In", "Between", "Like"].includes(result.type)) {
      const negative = result.not;
      delete result.not;
      if (negative) return { type: "UnaryOp", operator: "NOT", operand: result };
    }
    if (result.type === "BinaryOp" && result.operator === "IS NOT NULL") {
      return { type: "UnaryOp", operator: "NOT", operand: { ...result, operator: "IS NULL" } };
    }
    if (result.type === "BinaryOp" && ["AND", "OR"].includes(result.operator)) {
      return {
        type: "BooleanChain",
        operator: result.operator,
        operands: [result.left, result.right].flatMap((x) => x?.type === "BooleanChain" && x.operator === result.operator ? x.operands : [x])
      };
    }
    return result;
  }
  function semanticallyEqual(left, right) {
    return semanticKey(left) === semanticKey(right);
  }
  function semanticKey(value) {
    return JSON.stringify(semanticAst(value), (_, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.keys(item).sort().map((key) => [key, item[key]])) : item);
  }

  // vendor/cdt41-query-builder/sdbl/sdblComments.ts
  function tokenKey(t) {
    return t.type + ":" + (t.type === "StringLiteral" /* StringLiteral */ ? t.value : t.value.toUpperCase());
  }
  function captureComments(text, ast, opaqueRanges) {
    const tokens = tokenizeSdbl(text, { includeComments: true });
    const lines = text.split(/\r?\n/);
    const contextLines = [...lines];
    for (const token of tokens) if (token.type === "Comment" /* Comment */)
      contextLines[token.line - 1] = contextLines[token.line - 1].slice(0, token.column - 1);
    let queryIndex = 0, seenCode = false, delimiterLine = -1;
    const owners = /* @__PURE__ */ new Map();
    for (const token of tokens) {
      if (token.type === "Comment" /* Comment */) {
        const index = !seenCode && token.line === delimiterLine ? queryIndex - 1 : queryIndex;
        owners.set(token, Math.max(0, Math.min(index, ast.queries.length - 1)));
        const query = ast.queries[Math.max(0, Math.min(index, ast.queries.length - 1))];
        if (!query) continue;
        const prefix = (lines[token.line - 1] || "").slice(0, token.column - 1).trim();
        const previous = contextLines.slice(0, token.line - 1).reverse().find((line) => line.trim());
        const next = contextLines.slice(token.line).find((line) => line.trim());
        const context = prefix || (seenCode ? previous : next) || "";
        (query._displayComments || (query._displayComments = [])).push({ text: token.raw, line: token.line, context: context.trim() });
      } else if (token.type === "Symbol" /* Symbol */ && token.value === ";" && !opaqueRanges.some(([start2, end]) => token.offset >= start2 && token.offset < end)) {
        if (seenCode) queryIndex++;
        seenCode = false;
        delimiterLine = token.line;
      } else if (token.type !== "EOF" /* EOF */) seenCode = true;
    }
    const comments = tokens.filter((t) => t.type === "Comment" /* Comment */ && !opaqueRanges.some(([start2, end]) => t.offset >= start2 && t.offset < end));
    if (!comments.length) return;
    const code = tokens.filter((t) => t.type !== "Comment" /* Comment */), keys = code.map(tokenKey);
    const ranges = [];
    let start = 0;
    code.forEach((t, i) => {
      const separator = t.type === "Symbol" /* Symbol */ && t.value === ";" && !opaqueRanges.some(([from, to]) => t.offset >= from && t.offset < to);
      if (!separator && t.type !== "EOF" /* EOF */) return;
      if (i > start) ranges.push({ start, end: i });
      start = i + 1;
    });
    if (code.length > start) ranges.push({ start, end: code.length });
    const anchored = ranges.length === ast.queries.length;
    if (anchored) ast.queries.forEach((query, k) => {
      query._commentKey = k;
      query._commentSemantics = semanticKey(query);
    });
    ast._comments = comments.map((t) => {
      const boundary = code.findIndex((x) => x.offset > t.offset);
      const index = boundary < 0 ? code.length : boundary;
      const trailing = (lines[t.line - 1] || "").slice(0, t.column - 1).trim() !== "";
      const comment = {
        text: t.raw,
        before: keys.slice(Math.max(0, index - 4), index),
        after: keys.slice(index, index + 4),
        trailing,
        line: t.line,
        column: t.column,
        context: { before: keys.slice(Math.max(0, index - 64), index), after: keys.slice(index, index + 64) },
        ordinal: 0,
        count: 0
      };
      const matches = windowMatches(keys, comment);
      comment.ordinal = matches.indexOf(index);
      comment.count = matches.length;
      const owner = owners.get(t);
      if (anchored && owner !== void 0) comment.statement = statementAnchor(
        keys.slice(ranges[owner].start, ranges[owner].end),
        index - ranges[owner].start,
        owner,
        index > ranges[owner].end
      );
      return comment;
    });
    ast._originalText = text;
    ast._originalSemantics = semanticKey(ast);
  }
  function statementAnchor(keys, index, key, afterSeparator) {
    const at = Math.max(0, Math.min(index, keys.length));
    const anchor = {
      key,
      afterSeparator,
      before: keys.slice(Math.max(0, at - 4), at),
      after: keys.slice(at, at + 4),
      context: { before: keys.slice(Math.max(0, at - 64), at), after: keys.slice(at, at + 64) },
      ordinal: 0,
      count: 0
    };
    const matches = windowMatches(keys, anchor);
    anchor.ordinal = matches.indexOf(at);
    anchor.count = matches.length;
    return anchor;
  }
  function sameKeys(keys, start, expected) {
    if (start < 0 || start + expected.length > keys.length) return false;
    for (let i = 0; i < expected.length; i++) if (keys[start + i] !== expected[i]) return false;
    return true;
  }
  function windowMatches(keys, comment) {
    if (!comment.before.length && !comment.after.length) return [0];
    const result = [];
    for (let i = comment.before.length; i <= keys.length; i++)
      if (sameKeys(keys, i - comment.before.length, comment.before) && sameKeys(keys, i, comment.after)) result.push(i);
    return result;
  }
  function contextAgreement(keys, i, context) {
    let score = 0;
    for (let k = 1; k <= context.before.length && keys[i - k] === context.before[context.before.length - k]; k++) score++;
    for (let k = 0; k < context.after.length && keys[i + k] === context.after[k]; k++) score++;
    return score;
  }
  var MIN_CONTEXT_AGREEMENT = 6;
  function contextPosition(keys, comment) {
    if (!comment.context) return -1;
    let best = -1, at = -1, ties = 0;
    for (let i = 0; i <= keys.length; i++) {
      const score = contextAgreement(keys, i, comment.context);
      if (score > best) {
        best = score;
        at = i;
        ties = 1;
      } else if (score === best) ties++;
    }
    return best >= MIN_CONTEXT_AGREEMENT && ties === 1 ? at : -1;
  }
  function commentPosition(keys, comment, unchanged) {
    const candidates = windowMatches(keys, comment);
    if (candidates.length === 1) return candidates[0];
    if (!candidates.length) {
      const at = contextPosition(keys, comment);
      if (at >= 0) return at;
      if (!comment.before.length) return 0;
      if (!comment.after.length) return keys.length;
      return -1;
    }
    if (unchanged && comment.count === candidates.length && comment.ordinal >= 0) return candidates[comment.ordinal];
    if (!comment.context) return -1;
    const scores = candidates.map((i) => contextAgreement(keys, i, comment.context));
    const best = Math.max(...scores);
    return scores.filter((score) => score === best).length === 1 ? candidates[scores.indexOf(best)] : -1;
  }
  function statementPosition(keys, comment, ast, counts) {
    const anchor = comment.statement;
    if (!anchor || !counts || counts.length !== ast.queries.length) return -1;
    const owners = ast.queries.map((q, k2) => q?._commentKey === anchor.key ? k2 : -1).filter((k2) => k2 >= 0);
    if (owners.length !== 1) return -1;
    const k = owners[0];
    let start = 0;
    for (let i = 0; i < k; i++) start += counts[i] + 1;
    const end = start + counts[k];
    if (end > keys.length) return -1;
    const query = ast.queries[k];
    const unchanged = query._commentSemantics !== void 0 && semanticKey(query) === query._commentSemantics;
    const at = commentPosition(keys.slice(start, end), anchor, unchanged);
    if (at < 0) return -1;
    if (anchor.afterSeparator && at === end - start && keys[end] === "Symbol" /* Symbol */ + ":;") return end + 1;
    return start + at;
  }
  function restoreComments(text, ast, statements) {
    if (!ast._comments?.length) return text;
    const tokens = tokenizeSdbl(text, { includeComments: false }).filter((t) => t.type !== "EOF" /* EOF */);
    const keys = tokens.map(tokenKey), insertions = /* @__PURE__ */ new Map();
    const unchanged = ast._originalSemantics !== void 0 && semanticKey(ast) === ast._originalSemantics;
    const counts = statements?.map((s) => tokenizeSdbl(s, { includeComments: false }).filter((t) => t.type !== "EOF" /* EOF */).length);
    for (const comment of ast._comments) {
      let at = statementPosition(keys, comment, ast, counts);
      if (at < 0) at = commentPosition(keys, comment, unchanged);
      if (at < 0) {
        const error = new Error("\u041D\u0435\u043B\u044C\u0437\u044F \u043E\u0434\u043D\u043E\u0437\u043D\u0430\u0447\u043D\u043E \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F \u043F\u043E\u0441\u043B\u0435 \u044D\u0442\u043E\u0439 \u043F\u0440\u0430\u0432\u043A\u0438: " + comment.text);
        if (comment.line) Object.assign(error, { sdblLine: comment.line, sdblColumn: comment.column, sdblLength: comment.text.length });
        throw error;
      }
      const previous = tokens[at - 1], next = tokens[at];
      let position, insert;
      if (comment.trailing && previous) {
        const end = text.indexOf("\n", previous.offset + previous.raw.length);
        position = end < 0 ? text.length : end;
        insert = " " + comment.text;
      } else {
        const offset = next ? next.offset : text.length;
        const lineStart = text.lastIndexOf("\n", offset - 1) + 1;
        const lead = text.slice(lineStart, offset);
        if (next && !lead.trim()) {
          position = lineStart;
          insert = lead + comment.text + "\n";
        } else {
          position = offset;
          insert = "\n" + comment.text + "\n";
        }
      }
      const list = insertions.get(position) || [];
      list.push(insert);
      insertions.set(position, list);
    }
    for (const [position, inserts] of [...insertions].sort((a, b) => b[0] - a[0])) {
      text = text.slice(0, position) + inserts.join("") + text.slice(position);
    }
    return text;
  }

  // vendor/cdt41-query-builder/sdbl/sdblParser.ts
  function parseSdbl(input) {
    const tokens = typeof input === "string" ? tokenizeSdbl(input, { includeComments: false, includeEof: true }) : input.filter((t) => t.type !== "Comment" /* Comment */);
    if (tokens.length === 0 || tokens[tokens.length - 1].type !== "EOF" /* EOF */) {
      tokens.push({
        type: "EOF" /* EOF */,
        value: "",
        raw: "",
        line: 0,
        column: 0,
        offset: 0
      });
    }
    const parser = new SdblParser(tokens, typeof input === "string" ? input : void 0);
    let pkg;
    try {
      pkg = parser.parsePackage();
    } catch (error) {
      if (error instanceof Error && !error.sdblParse) parser.fail(error.message);
      throw error;
    }
    if (typeof input === "string") captureComments(input, pkg, parser.opaqueRanges);
    return pkg;
  }
  var RESERVED_KEYWORDS = /* @__PURE__ */ new Set([
    "SELECT" /* Select */,
    "FROM" /* From */,
    "WHERE" /* Where */,
    "AND" /* And */,
    "OR" /* Or */,
    "NOT" /* Not */,
    "AS" /* As */,
    "LEFT" /* Left */,
    "RIGHT" /* Right */,
    "FULL" /* Full */,
    "INNER" /* Inner */,
    "OUTER" /* Outer */,
    "JOIN" /* Join */,
    "ON" /* On */,
    "BY" /* By */,
    "GROUP" /* Group */,
    "ORDER" /* Order */,
    "UNION" /* Union */,
    "HAVING" /* Having */,
    "INTO" /* Into */,
    "DROP" /* Drop */
  ]);
  var NOT_AFTER_DOT_KEYWORDS = /* @__PURE__ */ new Set([
    "AS" /* As */,
    "SELECT" /* Select */,
    "FROM" /* From */,
    "WHERE" /* Where */,
    "UNION" /* Union */,
    "INTO" /* Into */,
    "DROP" /* Drop */,
    "HAVING" /* Having */,
    "AND" /* And */,
    "OR" /* Or */
  ]);
  var SdblParser = class {
    constructor(tokens, input) {
      __publicField(this, "tokens", tokens);
      __publicField(this, "input", input);
      __publicField(this, "pos", 0);
      __publicField(this, "runtimeTemplate", false);
      __publicField(this, "opaqueRanges", []);
    }
    parseBrace() {
      const first = this.peek();
      this.consumeSymbol("{");
      let depth = 1;
      const consumed = [first];
      while (depth && !this.isAtEnd()) {
        const token = this.advance();
        consumed.push(token);
        if (token.value === "{") depth++;
        else if (token.value === "}") depth--;
      }
      if (depth) this.fail("\u041D\u0435\u0437\u0430\u043A\u0440\u044B\u0442\u0430\u044F \u0434\u0438\u0440\u0435\u043A\u0442\u0438\u0432\u0430 \u0421\u041A\u0414", first);
      const end = consumed[consumed.length - 1];
      this.opaqueRanges.push([first.offset, end.offset + end.raw.length]);
      return this.input !== void 0 ? this.input.slice(first.offset, end.offset + end.raw.length) : consumed.map((x) => x.raw).join(" ");
    }
    isBraceClause() {
      return this.checkSymbol("{") && /^(SELECT|FROM|WHERE|GROUP|ORDER|TOTALS|HAVING|LEFT|RIGHT|INNER|FULL|JOIN|ХАРАКТЕРИСТИКИ)$/i.test(this.peek(1)?.value || "");
    }
    parsePackage() {
      const queries = [];
      while (!this.isAtEnd()) {
        if (this.matchSymbol(";")) {
          continue;
        }
        if (this.isAtEnd()) {
          break;
        }
        const leading = [];
        while (this.isTemplateFragment() && !this.isAtEnd()) {
          this.runtimeTemplate = true;
          leading.push(this.consumeFragment());
        }
        if (this.matchKeyword("DROP" /* Drop */)) {
          queries.push(this.parseDropTable());
        } else if (this.matchKeyword("SELECT" /* Select */)) {
          const statement = this.parseSelectStatement(true);
          if (leading.length) statement.extensions = leading.map((raw) => ({ after: "beforeSelect", raw })).concat(statement.extensions || []);
          queries.push(statement);
        } else {
          this.fail("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0412\u042B\u0411\u0420\u0410\u0422\u042C \u0438\u043B\u0438 \u0423\u041D\u0418\u0427\u0422\u041E\u0416\u0418\u0422\u042C");
        }
        if (!this.matchSymbol(";") && !this.isAtEnd()) {
          const tok = this.peek();
          if (this.checkKeyword("SELECT" /* Select */) || this.checkKeyword("DROP" /* Drop */))
            this.fail("\u041C\u0435\u0436\u0434\u0443 \u0437\u0430\u043F\u0440\u043E\u0441\u0430\u043C\u0438 \u043F\u0430\u043A\u0435\u0442\u0430 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB;\xBB", tok);
          if (this.checkSymbol(")")) this.fail("\u041B\u0438\u0448\u043D\u044F\u044F \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u044E\u0449\u0430\u044F \u0441\u043A\u043E\u0431\u043A\u0430", tok);
          this.fail("\u0421\u0438\u043D\u0442\u0430\u043A\u0441\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u043E\u0448\u0438\u0431\u043A\u0430", tok);
        }
      }
      return { queries, ...this.runtimeTemplate ? { _runtimeTemplate: true } : {} };
    }
    // --- DROP TABLE ---
    parseDropTable() {
      if (this.checkKeyword("SELECT" /* Select */) === false && this.peek()?.raw.toUpperCase() === "TABLE") {
        this.advance();
      }
      const tableName = this.parseCompoundName();
      return {
        type: "DropTable",
        tableName
      };
    }
    // --- SELECT STATEMENT ---
    parseSelectStatement(allowUnions = true) {
      let distinct = void 0;
      let allowed = void 0;
      let top = void 0;
      let forUpdate = void 0;
      let forUpdateTables = void 0;
      let autoOrder = void 0;
      let into = void 0;
      let indexBy = void 0;
      let indexSets;
      const extensions = [];
      const extras = (after) => {
        for (; ; ) {
          if (this.checkSymbol("{") && this.isBraceClause()) extensions.push({ after, raw: this.parseBrace() });
          else if (this.isTemplateFragment()) {
            this.runtimeTemplate = true;
            extensions.push({ after, raw: this.consumeFragment() });
          } else break;
        }
      };
      while (!this.isAtEnd()) {
        if (this.matchKeyword("DISTINCT" /* Distinct */)) {
          distinct = true;
        } else if (this.matchKeyword("ALLOWED" /* Allowed */)) {
          allowed = true;
        } else if (this.matchKeyword("TOP" /* Top */)) {
          if (this.peek()?.type === "Parameter" /* Parameter */) top = "&" + this.advance().value;
          else if (this.checkSymbol("%")) top = this.consumeTemplateName();
          else {
            const topTok = this.consume("NumberLiteral" /* NumberLiteral */, "\u041F\u043E\u0441\u043B\u0435 \u041F\u0415\u0420\u0412\u042B\u0415 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0446\u0435\u043B\u043E\u0435 \u0447\u0438\u0441\u043B\u043E");
            if (!/^\d+$/.test(topTok.value)) this.fail("\u041F\u043E\u0441\u043B\u0435 \u041F\u0415\u0420\u0412\u042B\u0415 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0446\u0435\u043B\u043E\u0435 \u0447\u0438\u0441\u043B\u043E", topTok);
            top = Number(topTok.value);
          }
        } else {
          break;
        }
      }
      const fields = [];
      do {
        fields.push(this.parseSelectedField());
      } while (this.matchSymbol(","));
      {
        const next = this.peek();
        if (next && (next.type === "Identifier" /* Identifier */ || next.type === "NumberLiteral" /* NumberLiteral */ || next.type === "StringLiteral" /* StringLiteral */ || next.type === "Keyword" /* Keyword */ && !this.isReserved(next) && !this.isSectionKeyword(next) && [
          "SUM" /* Sum */,
          "COUNT" /* Count */,
          "MAX" /* Max */,
          "MIN" /* Min */,
          "AVG" /* Avg */,
          "CASE" /* Case */,
          "CAST" /* Cast */,
          "NULL" /* Null */,
          "TRUE" /* True */,
          "FALSE" /* False */,
          "UNDEFINED" /* Undefined */
        ].includes(next.value)))
          this.fail("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0437\u0430\u043F\u044F\u0442\u0430\u044F \u043C\u0435\u0436\u0434\u0443 \u043F\u043E\u043B\u044F\u043C\u0438 \u0438\u043B\u0438 \u0418\u0417", next);
      }
      extras("afterFields");
      if (this.matchKeyword("INTO" /* Into */)) {
        this.expectName("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0438\u043C\u044F \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E\u0439 \u0442\u0430\u0431\u043B\u0438\u0446\u044B");
        into = this.consumeTemplateName();
        if (this.matchKeyword("INDEX" /* Index */)) {
          if (!this.matchOnOrBy()) this.fail("\u041F\u043E\u0441\u043B\u0435 \u0418\u041D\u0414\u0415\u041A\u0421\u0418\u0420\u041E\u0412\u0410\u0422\u042C \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u041F\u041E");
          {
            const index = this.parseIndexFields();
            indexBy = index.fields;
            indexSets = index.sets;
          }
        }
      }
      extras("afterInto");
      let from = void 0;
      if (this.matchKeyword("FROM" /* From */)) {
        from = this.parseFromClauseList();
      }
      extras("afterFrom");
      if (!into && this.matchKeyword("INTO" /* Into */)) {
        this.expectName("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0438\u043C\u044F \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E\u0439 \u0442\u0430\u0431\u043B\u0438\u0446\u044B");
        into = this.consumeTemplateName();
        if (this.matchKeyword("INDEX" /* Index */)) {
          if (!this.matchOnOrBy()) this.fail("\u041F\u043E\u0441\u043B\u0435 \u0418\u041D\u0414\u0415\u041A\u0421\u0418\u0420\u041E\u0412\u0410\u0422\u042C \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u041F\u041E");
          {
            const index = this.parseIndexFields();
            indexBy = index.fields;
            indexSets = index.sets;
          }
        }
      }
      let where = void 0;
      if (this.matchKeyword("WHERE" /* Where */)) {
        where = this.parseExpression();
      }
      extras("afterWhere");
      let groupBy = void 0;
      if (this.matchKeyword("GROUP" /* Group */)) {
        if (!this.matchOnOrBy()) this.fail("\u041F\u043E\u0441\u043B\u0435 \u0421\u0413\u0420\u0423\u041F\u041F\u0418\u0420\u041E\u0412\u0410\u0422\u042C \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u041F\u041E");
        groupBy = [];
        do {
          groupBy.push(this.parseExpression());
        } while (this.matchSymbol(","));
      }
      extras("afterGroupBy");
      let having = void 0;
      if (this.matchKeyword("HAVING" /* Having */)) {
        having = this.parseExpression();
      }
      extras("afterHaving");
      if (!indexBy && !indexSets && this.matchKeyword("INDEX" /* Index */)) {
        if (!this.matchOnOrBy()) this.fail("\u041F\u043E\u0441\u043B\u0435 \u0418\u041D\u0414\u0415\u041A\u0421\u0418\u0420\u041E\u0412\u0410\u0422\u042C \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u041F\u041E");
        {
          const index = this.parseIndexFields();
          indexBy = index.fields;
          indexSets = index.sets;
        }
      }
      extras("afterIndex");
      let unions = void 0;
      if (allowUnions) {
        while (this.checkKeyword("UNION" /* Union */)) {
          this.advance();
          let unionType = "Union";
          if (this.matchKeyword("ALL" /* All */)) {
            unionType = "UnionAll";
          }
          this.consumeKeyword("SELECT" /* Select */, "\u041F\u043E\u0441\u043B\u0435 \u041E\u0411\u042A\u0415\u0414\u0418\u041D\u0418\u0422\u042C \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0412\u042B\u0411\u0420\u0410\u0422\u042C");
          const statement = this.parseSelectStatement(false);
          if (!unions) {
            unions = [];
          }
          unions.push({ unionType, statement });
        }
      }
      extras("afterUnions");
      let orderBy = void 0;
      if (this.matchKeyword("ORDER" /* Order */)) {
        if (!this.matchOnOrBy()) this.fail("\u041F\u043E\u0441\u043B\u0435 \u0423\u041F\u041E\u0420\u042F\u0414\u041E\u0427\u0418\u0422\u042C \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u041F\u041E");
        orderBy = [];
        do {
          if (this.matchKeyword("AUTOORDER" /* Autoorder */)) {
            autoOrder = true;
            break;
          }
          const expr = this.parseExpression();
          let direction = void 0;
          const hierarchy = this.matchKeyword("HIERARCHY" /* Hierarchy */) || void 0;
          if (this.matchKeyword("ASC" /* Asc */)) {
            direction = "Asc";
          } else if (this.matchKeyword("DESC" /* Desc */)) {
            direction = "Desc";
          }
          orderBy.push(hierarchy ? { expression: expr, direction, hierarchy } : { expression: expr, direction });
          if (this.matchKeyword("AUTOORDER" /* Autoorder */)) {
            autoOrder = true;
          }
        } while (this.matchSymbol(","));
      }
      extras("afterOrderBy");
      if (this.matchKeyword("AUTOORDER" /* Autoorder */)) {
        autoOrder = true;
      }
      let totals = void 0;
      if (this.matchKeyword("TOTALS" /* Totals */)) {
        totals = this.parseTotalsClause();
      }
      if (this.matchKeyword("AUTOORDER" /* Autoorder */)) {
        autoOrder = true;
      }
      extras("afterTotals");
      if (this.matchKeyword("FOR UPDATE" /* ForUpdate */)) {
        forUpdate = true;
        if (this.isTableIdentifierStart()) {
          const tableNames = [];
          do {
            tableNames.push(this.parseCompoundName());
          } while (this.matchSymbol(","));
          if (tableNames.length > 0) {
            forUpdateTables = tableNames;
          }
        }
      }
      if (this.matchKeyword("AUTOORDER" /* Autoorder */)) {
        autoOrder = true;
      }
      if (!indexBy && !indexSets && this.matchKeyword("INDEX" /* Index */)) {
        if (!this.matchOnOrBy()) this.fail("\u041F\u043E\u0441\u043B\u0435 \u0418\u041D\u0414\u0415\u041A\u0421\u0418\u0420\u041E\u0412\u0410\u0422\u042C \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u041F\u041E");
        const index = this.parseIndexFields();
        indexBy = index.fields;
        indexSets = index.sets;
      }
      extras("end");
      const selectStmt = {
        type: "Select",
        fields
      };
      if (extensions.length) selectStmt.extensions = extensions;
      if (distinct !== void 0) {
        selectStmt.distinct = distinct;
      }
      if (allowed !== void 0) {
        selectStmt.allowed = allowed;
      }
      if (top !== void 0) {
        selectStmt.top = top;
      }
      if (forUpdate !== void 0) {
        selectStmt.forUpdate = forUpdate;
      }
      if (forUpdateTables !== void 0 && forUpdateTables.length > 0) {
        selectStmt.forUpdateTables = forUpdateTables;
      }
      if (autoOrder !== void 0) {
        selectStmt.autoOrder = autoOrder;
      }
      if (into !== void 0) {
        selectStmt.into = into;
      }
      if (indexBy !== void 0) {
        selectStmt.indexBy = indexBy;
      }
      if (indexSets) selectStmt.indexSets = indexSets;
      if (from !== void 0) {
        selectStmt.from = from;
      }
      if (where !== void 0) {
        selectStmt.where = where;
      }
      if (groupBy !== void 0) {
        selectStmt.groupBy = groupBy;
      }
      if (having !== void 0) {
        selectStmt.having = having;
      }
      if (unions !== void 0) {
        selectStmt.unions = unions;
      }
      if (orderBy !== void 0) {
        selectStmt.orderBy = orderBy;
      }
      if (totals !== void 0) {
        selectStmt.totals = totals;
      }
      return selectStmt;
    }
    parseIndexFields() {
      if (/^(НАБОРАМ|SETS)$/i.test(this.peek()?.raw || "")) {
        this.advance();
        this.consumeSymbol("(");
        const sets = [];
        do {
          this.consumeSymbol("(");
          const fields2 = [];
          do {
            fields2.push(this.parseCompoundName());
          } while (this.matchSymbol(","));
          this.consumeSymbol(")");
          sets.push(fields2);
        } while (this.matchSymbol(","));
        this.consumeSymbol(")");
        return { sets };
      }
      const fields = [];
      do {
        fields.push(this.parseCompoundName());
      } while (this.matchSymbol(","));
      return { fields };
    }
    // --- FIELDS ---
    parseSelectedField() {
      let expression;
      if (this.matchSymbol("*")) {
        expression = { type: "Identifier", name: "*" };
      } else {
        expression = this.parseExpression();
      }
      let alias = void 0;
      if (this.matchKeyword("AS" /* As */)) {
        this.expectName("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u043F\u0441\u0435\u0432\u0434\u043E\u043D\u0438\u043C \u043F\u043E\u0441\u043B\u0435 \u041A\u0410\u041A");
        alias = this.consumeTemplateName();
      } else if (this.isPotentialAlias()) {
        alias = this.consumeTemplateName();
      }
      return { expression, alias };
    }
    isNonAliasKeyword(tok) {
      if (tok.type === "Keyword" /* Keyword */) {
        const kw = tok.value;
        return kw === "ON" /* On */ || kw === "BY" /* By */ || kw === "JOIN" /* Join */ || kw === "LEFT" /* Left */ || kw === "RIGHT" /* Right */ || kw === "FULL" /* Full */ || kw === "INNER" /* Inner */ || kw === "OUTER" /* Outer */ || kw === "AS" /* As */;
      }
      const rawUpper = tok.raw.toUpperCase();
      return rawUpper === "\u041F\u041E" || rawUpper === "ON" || rawUpper === "BY";
    }
    isPotentialAlias() {
      const tok = this.peek();
      if (!tok) {
        return false;
      }
      if (tok.type !== "Identifier" /* Identifier */ && tok.type !== "Keyword" /* Keyword */) {
        return false;
      }
      if (this.isSectionKeyword(tok) || this.isJoinStart() || this.isNonAliasKeyword(tok)) {
        return false;
      }
      return true;
    }
    // --- FROM AND JOINS ---
    parseFromClauseList() {
      const list = [];
      do {
        const source = this.parseTableOrSubquery();
        let alias = void 0;
        if (this.matchKeyword("AS" /* As */)) {
          this.expectName("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u043F\u0441\u0435\u0432\u0434\u043E\u043D\u0438\u043C \u043F\u043E\u0441\u043B\u0435 \u041A\u0410\u041A");
          alias = this.consumeTemplateName();
        } else if (this.isPotentialFromAlias()) {
          alias = this.consumeTemplateName();
        }
        const joins = [];
        while (this.isJoinStart()) {
          joins.push(...this.parseJoinSequence());
        }
        while (this.checkSymbol(",")) {
          this.advance();
          if (!this.isJoinStart()) {
            this.pos--;
            break;
          }
          while (this.isJoinStart()) joins.push(...this.parseJoinSequence());
        }
        list.push({
          source,
          alias,
          joins: joins.length > 0 ? joins : void 0
        });
      } while (this.matchSymbol(","));
      return normalizeFromClauses(list);
    }
    isPotentialFromAlias() {
      const tok = this.peek();
      if (!tok) {
        return false;
      }
      if (tok.type !== "Identifier" /* Identifier */ && tok.type !== "Keyword" /* Keyword */) {
        return false;
      }
      if (this.isJoinStart() || this.isSectionKeyword(tok) || this.isNonAliasKeyword(tok)) {
        return false;
      }
      return true;
    }
    parseTableOrSubquery() {
      const first = this.peek();
      if (!first || first.type === "EOF" /* EOF */ || this.isReserved(first))
        this.fail("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0438\u043C\u044F \u0442\u0430\u0431\u043B\u0438\u0446\u044B", first);
      if (this.matchSymbol("(")) {
        if (this.checkKeyword("SELECT" /* Select */)) {
          this.advance();
          const query = this.parseSelectStatement(true);
          this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB \u043F\u043E\u0441\u043B\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0433\u043E \u0437\u0430\u043F\u0440\u043E\u0441\u0430");
          return {
            type: "Subquery",
            query
          };
        }
        const clauses = this.parseFromClauseList();
        this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB \u043F\u043E\u0441\u043B\u0435 \u0441\u043E\u0435\u0434\u0438\u043D\u044F\u0435\u043C\u044B\u0445 \u0442\u0430\u0431\u043B\u0438\u0446");
        return { type: "JoinedTable", clauses };
      }
      const name = this.peek()?.type === "Parameter" /* Parameter */ ? "&" + this.advance().value : this.parseCompoundName();
      let params = void 0;
      if (this.checkSymbol("(")) {
        params = this.parseVirtualTableParams();
      }
      return {
        type: "Table",
        name,
        params
      };
    }
    parseVirtualTableParams() {
      this.consumeSymbol("(");
      const params = [];
      if (this.checkSymbol(")")) {
        this.consumeSymbol(")");
        return params;
      }
      while (!this.isAtEnd()) {
        if (this.checkSymbol(",")) {
          params.push({
            type: "Literal",
            valueType: "null",
            value: null,
            raw: ""
          });
          this.advance();
          if (this.checkSymbol(")")) {
            params.push({
              type: "Literal",
              valueType: "null",
              value: null,
              raw: ""
            });
            break;
          }
        } else if (this.checkSymbol(")")) {
          break;
        } else {
          params.push(this.parseExpression());
          if (this.matchSymbol(",")) {
            if (this.checkSymbol(")")) {
              params.push({
                type: "Literal",
                valueType: "null",
                value: null,
                raw: ""
              });
              break;
            }
          } else {
            break;
          }
        }
      }
      this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB \u043F\u043E\u0441\u043B\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u043E\u0432 \u0432\u0438\u0440\u0442\u0443\u0430\u043B\u044C\u043D\u043E\u0439 \u0442\u0430\u0431\u043B\u0438\u0446\u044B");
      return params;
    }
    isJoinStart() {
      if (this.checkSymbol("{") && /^(LEFT|RIGHT|FULL|INNER|JOIN)$/.test(this.peek(1)?.value || "")) return true;
      const tok = this.peek();
      if (!tok || tok.type !== "Keyword" /* Keyword */) {
        return false;
      }
      const kw = tok.value;
      return kw === "LEFT" /* Left */ || kw === "RIGHT" /* Right */ || kw === "FULL" /* Full */ || kw === "INNER" /* Inner */ || kw === "JOIN" /* Join */;
    }
    parseJoinSequence() {
      if (!this.matchSymbol("{")) return [this.parseJoinClause()];
      const joins = [];
      do {
        joins.push(this.parseJoinClause());
      } while (this.isJoinStart());
      this.consumeSymbol("}", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB}\xBB \u043F\u043E\u0441\u043B\u0435 \u043D\u0435\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0445 \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0439");
      joins[0].optional = true;
      joins[joins.length - 1].optionalEnd = true;
      return joins;
    }
    parseJoinClause() {
      let joinType = "Inner";
      if (this.matchKeyword("LEFT" /* Left */)) {
        joinType = "Left";
        this.matchKeyword("OUTER" /* Outer */);
        this.consumeKeyword("JOIN" /* Join */, "\u041F\u043E\u0441\u043B\u0435 \u041B\u0415\u0412\u041E\u0415 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0421\u041E\u0415\u0414\u0418\u041D\u0415\u041D\u0418\u0415");
      } else if (this.matchKeyword("RIGHT" /* Right */)) {
        joinType = "Right";
        this.matchKeyword("OUTER" /* Outer */);
        this.consumeKeyword("JOIN" /* Join */, "\u041F\u043E\u0441\u043B\u0435 \u041F\u0420\u0410\u0412\u041E\u0415 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0421\u041E\u0415\u0414\u0418\u041D\u0415\u041D\u0418\u0415");
      } else if (this.matchKeyword("FULL" /* Full */)) {
        joinType = "Full";
        this.matchKeyword("OUTER" /* Outer */);
        this.consumeKeyword("JOIN" /* Join */, "\u041F\u043E\u0441\u043B\u0435 \u041F\u041E\u041B\u041D\u041E\u0415 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0421\u041E\u0415\u0414\u0418\u041D\u0415\u041D\u0418\u0415");
      } else if (this.matchKeyword("INNER" /* Inner */)) {
        joinType = "Inner";
        this.consumeKeyword("JOIN" /* Join */, "\u041F\u043E\u0441\u043B\u0435 \u0412\u041D\u0423\u0422\u0420\u0415\u041D\u041D\u0415\u0415 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0421\u041E\u0415\u0414\u0418\u041D\u0415\u041D\u0418\u0415");
      } else if (this.matchKeyword("JOIN" /* Join */)) {
        joinType = "Inner";
      }
      let source = this.parseTableOrSubquery();
      let alias = void 0;
      if (this.matchKeyword("AS" /* As */)) {
        this.expectName("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u043F\u0441\u0435\u0432\u0434\u043E\u043D\u0438\u043C \u043F\u043E\u0441\u043B\u0435 \u041A\u0410\u041A");
        alias = this.consumeIdentifierOrKeyword();
      } else if (this.isPotentialFromAlias()) {
        alias = this.consumeIdentifierOrKeyword();
      }
      const nested = [];
      while (this.isJoinStart()) nested.push(...this.parseJoinSequence());
      if (nested.length) {
        source = { type: "JoinedTable", clauses: [{ source, alias, joins: nested }] };
        alias = void 0;
      }
      if (!this.matchOnOrBy()) this.fail("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u041F\u041E \u0441 \u0443\u0441\u043B\u043E\u0432\u0438\u0435\u043C \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u044F");
      const on = this.parseExpression();
      return {
        joinType,
        source,
        alias,
        on
      };
    }
    // --- TOTALS ---
    parseTotalsClause() {
      const fields = [];
      if (!this.checkOnOrBy()) {
        do {
          const expr = this.parseExpression();
          let alias = void 0;
          if (this.matchKeyword("AS" /* As */)) {
            this.expectName("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u043F\u0441\u0435\u0432\u0434\u043E\u043D\u0438\u043C \u043F\u043E\u0441\u043B\u0435 \u041A\u0410\u041A");
            alias = this.consumeIdentifierOrKeyword();
          } else if (this.isPotentialAlias()) {
            alias = this.consumeIdentifierOrKeyword();
          }
          fields.push({ expression: expr, alias });
        } while (this.matchSymbol(",") && !this.checkOnOrBy());
      }
      if (this.checkOnOrBy()) {
        this.matchOnOrBy();
      }
      const by = [];
      let overall = void 0;
      do {
        const tok = this.peek();
        const rawUpper = tok?.raw.toUpperCase() || "";
        if (rawUpper === "\u041E\u0411\u0429\u0418\u0415" || rawUpper === "OVERALL") {
          overall = true;
          this.advance();
          continue;
        }
        const expr = this.parseExpression();
        let hierarchy = void 0;
        let hierarchyType = void 0;
        let period = void 0;
        let periods = void 0;
        let periodDefinition = void 0;
        while (!this.isAtEnd()) {
          if (this.matchKeyword("ONLY" /* Only */)) {
            if (this.matchKeyword("HIERARCHY" /* Hierarchy */)) {
              hierarchy = true;
              hierarchyType = "OnlyHierarchy";
            }
          } else if (this.matchKeyword("HIERARCHY" /* Hierarchy */)) {
            hierarchy = true;
            hierarchyType = "All";
          } else {
            const nextRaw = this.peek()?.raw.toUpperCase();
            if (nextRaw === "\u041F\u0415\u0420\u0418\u041E\u0414\u0410\u041C\u0418" || nextRaw === "PERIODS") {
              this.advance();
              period = true;
              periods = true;
              if (this.matchSymbol("(")) {
                let periodType = void 0;
                let from = void 0;
                let to = void 0;
                if (!this.checkSymbol(",") && !this.checkSymbol(")")) {
                  periodType = this.consumeIdentifierOrKeyword();
                }
                if (this.matchSymbol(",")) {
                  if (!this.checkSymbol(",") && !this.checkSymbol(")")) {
                    from = this.parseExpression();
                  }
                  if (this.matchSymbol(",")) {
                    if (!this.checkSymbol(")")) {
                      to = this.parseExpression();
                    }
                  }
                }
                this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB \u043F\u043E\u0441\u043B\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u043E\u0432 \u041F\u0415\u0420\u0418\u041E\u0414\u0410\u041C\u0418");
                periodDefinition = {
                  periodType,
                  from,
                  to
                };
              }
            } else {
              break;
            }
          }
        }
        let byAlias = void 0;
        if (this.matchKeyword("AS" /* As */)) {
          this.expectName("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u043F\u0441\u0435\u0432\u0434\u043E\u043D\u0438\u043C \u043F\u043E\u0441\u043B\u0435 \u041A\u0410\u041A");
          byAlias = this.consumeIdentifierOrKeyword();
        }
        by.push({
          ...byAlias ? { alias: byAlias } : {},
          expression: expr,
          hierarchy,
          hierarchyType,
          period,
          periods,
          periodDefinition
        });
      } while (this.matchSymbol(","));
      return {
        fields: fields.length > 0 ? fields : void 0,
        by,
        overall
      };
    }
    // --- EXPRESSIONS ---
    parseExpression() {
      return this.parseOr();
    }
    parseOr() {
      let left = this.parseAnd();
      while (this.matchKeyword("OR" /* Or */)) {
        const right = this.parseAnd();
        left = {
          type: "BinaryOp",
          operator: "OR",
          left,
          right
        };
      }
      return left;
    }
    parseAnd() {
      let left = this.parseNot();
      while (this.matchKeyword("AND" /* And */)) {
        const right = this.parseNot();
        left = {
          type: "BinaryOp",
          operator: "AND",
          left,
          right
        };
      }
      return left;
    }
    parseNot() {
      if (this.checkKeyword("NOT" /* Not */)) {
        const next = this.peek(1);
        const isNextInBetweenLike = next && next.type === "Keyword" /* Keyword */ && (next.value === "IN" /* In */ || next.value === "BETWEEN" /* Between */ || next.value === "LIKE" /* Like */);
        if (!isNextInBetweenLike) {
          this.advance();
          const operand = this.parseNot();
          return {
            type: "UnaryOp",
            operator: "NOT",
            operand
          };
        }
      }
      return this.parseComparison();
    }
    parseComparison() {
      let expr = this.parseAdditive();
      while (!this.isAtEnd()) {
        let notFlag = false;
        if (this.checkKeyword("NOT" /* Not */)) {
          const next = this.peek(1);
          if (next && next.type === "Keyword" /* Keyword */ && (next.value === "IN" /* In */ || next.value === "BETWEEN" /* Between */ || next.value === "LIKE" /* Like */)) {
            this.advance();
            notFlag = true;
          }
        }
        const tok = this.peek();
        if (tok && tok.type === "Operator" /* Operator */ && (tok.value === "=" || tok.value === "<>" || tok.value === "<" || tok.value === ">" || tok.value === "<=" || tok.value === ">=")) {
          this.advance();
          const right = this.parseAdditive();
          expr = {
            type: "BinaryOp",
            operator: tok.value,
            left: expr,
            right
          };
          continue;
        }
        if (this.matchKeyword("BETWEEN" /* Between */)) {
          const from = this.parseAdditive();
          this.consumeKeyword("AND" /* And */, "\u0412 \u0443\u0441\u043B\u043E\u0432\u0438\u0438 \u041C\u0415\u0416\u0414\u0423 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0418");
          const to = this.parseAdditive();
          expr = {
            type: "Between",
            expression: expr,
            from,
            to,
            not: notFlag || void 0
          };
          continue;
        }
        if (this.matchKeyword("LIKE" /* Like */)) {
          const pattern = this.parseAdditive();
          let escape = void 0;
          if (this.matchKeyword("ESCAPE" /* Escape */)) {
            escape = this.parseAdditive();
          }
          expr = {
            type: "Like",
            expression: expr,
            pattern,
            escape,
            not: notFlag || void 0
          };
          continue;
        }
        if (this.matchKeyword("IN" /* In */)) {
          let inHierarchy = void 0;
          if (this.matchKeyword("HIERARCHY" /* Hierarchy */)) {
            inHierarchy = true;
          }
          this.consumeSymbol("(", "\u041F\u043E\u0441\u043B\u0435 \u0412 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB(\xBB");
          if (this.checkKeyword("SELECT" /* Select */)) {
            this.advance();
            const subquery = this.parseSelectStatement(true);
            this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB \u043F\u043E\u0441\u043B\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0433\u043E \u0437\u0430\u043F\u0440\u043E\u0441\u0430");
            expr = {
              type: "In",
              expression: expr,
              values: subquery,
              not: notFlag || void 0,
              inHierarchy
            };
          } else {
            const values = [];
            do {
              values.push(this.parseExpression());
            } while (this.matchSymbol(","));
            this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB \u043F\u043E\u0441\u043B\u0435 \u0441\u043F\u0438\u0441\u043A\u0430 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0439");
            expr = {
              type: "In",
              expression: expr,
              values,
              not: notFlag || void 0,
              inHierarchy
            };
          }
          continue;
        }
        if (this.matchKeyword("IS" /* Is */)) {
          let isNot = false;
          if (this.matchKeyword("NOT" /* Not */)) {
            isNot = true;
          }
          this.consumeKeyword("NULL" /* Null */, "\u041F\u043E\u0441\u043B\u0435 \u0415\u0421\u0422\u042C \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F NULL");
          expr = {
            type: "BinaryOp",
            operator: isNot ? "IS NOT NULL" : "IS NULL",
            left: expr,
            right: {
              type: "Literal",
              valueType: "null",
              value: null,
              raw: "NULL"
            }
          };
          continue;
        }
        if (this.matchKeyword("REFS" /* Refs */)) {
          const target = this.parseIdentifierOrCompound();
          expr = {
            type: "BinaryOp",
            operator: "REFS",
            left: expr,
            right: target
          };
          continue;
        }
        break;
      }
      while (this.checkSymbol("{") && !this.isBraceClause())
        expr = { type: "AnnotatedExpression", expression: expr, annotation: this.parseBrace() };
      return expr;
    }
    parseAdditive() {
      let left = this.parseMultiplicative();
      while (this.checkSymbol("+") || this.checkSymbol("-")) {
        const op = this.advance().value;
        const right = this.parseMultiplicative();
        left = {
          type: "BinaryOp",
          operator: op,
          left,
          right
        };
      }
      return left;
    }
    parseMultiplicative() {
      let left = this.parseUnary();
      while (this.checkSymbol("*") || this.checkSymbol("/")) {
        const op = this.advance().value;
        const right = this.parseUnary();
        left = {
          type: "BinaryOp",
          operator: op,
          left,
          right
        };
      }
      return left;
    }
    parseUnary() {
      if (this.matchSymbol("+")) {
        return this.parseUnary();
      }
      if (this.matchSymbol("-")) {
        const operand = this.parseUnary();
        return {
          type: "UnaryOp",
          operator: "-",
          operand
        };
      }
      let expression = this.parsePrimary();
      while (true) {
        if (this.matchSymbol(".")) {
          if (this.matchSymbol("(")) {
            const fields = [];
            do {
              fields.push(this.checkSymbol(",") || this.checkSymbol(")") ? { expression: { type: "RawExpression", raw: "" } } : this.parseSelectedField());
            } while (this.matchSymbol(","));
            this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB \u043F\u043E\u0441\u043B\u0435 \u0441\u043F\u0438\u0441\u043A\u0430 \u043F\u043E\u043B\u0435\u0439");
            expression = { type: "TableProjection", expression, fields };
          } else expression = { type: "MemberAccess", expression, member: this.consumeIdentifierOrKeyword() };
        } else break;
      }
      return expression;
    }
    parsePrimary() {
      const tok = this.peek();
      if (!tok) {
        this.fail("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u0435");
      }
      if (this.checkSymbol("%")) {
        return this.peek(2)?.value === "." || this.peek(3)?.value === "." ? this.parseIdentifierOrCompound() : { type: "RawExpression", raw: this.consumeTemplateName() };
      }
      if (this.checkSymbol("#")) return this.parseIdentifierOrCompound();
      if (this.checkSymbol("{")) return { type: "RawExpression", raw: this.parseBrace() };
      if (tok.type === "NumberLiteral" /* NumberLiteral */) {
        this.advance();
        return {
          type: "Literal",
          valueType: "number",
          value: Number(tok.value),
          raw: tok.raw
        };
      }
      if (tok.type === "StringLiteral" /* StringLiteral */) {
        this.advance();
        return {
          type: "Literal",
          valueType: "string",
          value: tok.value,
          raw: tok.raw
        };
      }
      if (tok.type === "Parameter" /* Parameter */) {
        this.advance();
        let name = tok.value;
        while (this.checkSymbol("%")) {
          name += this.consumeTemplateName();
          const next = this.peek(), previous = this.previous();
          if (next?.type === "Identifier" /* Identifier */ && next.offset === previous.offset + previous.raw.length)
            name += this.advance().raw;
        }
        return { type: "Parameter", name };
      }
      if (this.matchKeyword("TRUE" /* True */)) {
        return {
          type: "Literal",
          valueType: "boolean",
          value: true,
          raw: this.previous().raw
        };
      }
      if (this.matchKeyword("FALSE" /* False */)) {
        return {
          type: "Literal",
          valueType: "boolean",
          value: false,
          raw: this.previous().raw
        };
      }
      if (this.matchKeyword("NULL" /* Null */)) {
        return {
          type: "Literal",
          valueType: "null",
          value: null,
          raw: this.previous().raw
        };
      }
      if (this.matchKeyword("UNDEFINED" /* Undefined */)) {
        return {
          type: "Literal",
          valueType: "null",
          value: void 0,
          raw: this.previous().raw
        };
      }
      if ((this.checkKeyword("SUM" /* Sum */) || this.checkKeyword("COUNT" /* Count */) || this.checkKeyword("AVG" /* Avg */) || this.checkKeyword("MIN" /* Min */) || this.checkKeyword("MAX" /* Max */)) && this.peek(1)?.value === "(") {
        const aggTok = this.advance();
        const kw = aggTok.value;
        this.consumeSymbol("(", "\u041F\u043E\u0441\u043B\u0435 \u0430\u0433\u0440\u0435\u0433\u0430\u0442\u043D\u043E\u0439 \u0444\u0443\u043D\u043A\u0446\u0438\u0438 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB(\xBB");
        const distinct = this.matchKeyword("DISTINCT" /* Distinct */);
        let innerExpr;
        if (kw === "COUNT" /* Count */ && this.matchSymbol("*")) {
          innerExpr = { type: "Identifier", name: "*" };
        } else {
          innerExpr = this.parseExpression();
        }
        this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB \u043F\u043E\u0441\u043B\u0435 \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442\u0430 \u0430\u0433\u0440\u0435\u0433\u0430\u0442\u043D\u043E\u0439 \u0444\u0443\u043D\u043A\u0446\u0438\u0438");
        const aggregateType = kw === "SUM" /* Sum */ ? "Sum" : kw === "COUNT" /* Count */ ? "Count" : kw === "AVG" /* Avg */ ? "Avg" : kw === "MIN" /* Min */ ? "Min" : "Max";
        return {
          type: "Aggregate",
          aggregateType,
          distinct: distinct || void 0,
          expression: innerExpr
        };
      }
      if (this.matchKeyword("CASE" /* Case */)) {
        const cases = [];
        const operand = this.checkKeyword("WHEN" /* When */) ? void 0 : this.parseExpression();
        while (this.matchKeyword("WHEN" /* When */)) {
          const value = this.parseExpression();
          const when = operand ? { type: "BinaryOp", operator: "=", left: operand, right: value } : value;
          this.consumeKeyword("THEN" /* Then */, "\u0412 \u0412\u042B\u0411\u041E\u0420 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0422\u041E\u0413\u0414\u0410");
          const then = this.parseExpression();
          cases.push({ when, then });
        }
        let elseExpr = void 0;
        if (this.matchKeyword("ELSE" /* Else */)) {
          elseExpr = this.parseExpression();
        }
        this.consumeKeyword("END" /* End */, "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u041A\u041E\u041D\u0415\u0426 \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u0412\u042B\u0411\u041E\u0420");
        return {
          type: "CaseWhen",
          cases,
          else: elseExpr,
          simple: operand ? true : void 0
        };
      }
      if (this.matchSymbol("(")) {
        const expr = this.parseExpression();
        if (this.matchSymbol(",")) {
          const items = [expr];
          do {
            items.push(this.parseExpression());
          } while (this.matchSymbol(","));
          this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB \u043F\u043E\u0441\u043B\u0435 \u0441\u043F\u0438\u0441\u043A\u0430");
          return { type: "Tuple", items };
        }
        this.consumeSymbol(")", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB)\xBB");
        if (expr && typeof expr === "object") expr._parens = true;
        return expr;
      }
      if (this.isReserved(tok)) this.fail("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u0435", tok);
      if (tok.type === "Identifier" /* Identifier */ || tok.type === "Keyword" /* Keyword */) {
        if (this.checkKeyword("CAST" /* Cast */) && this.peek(1)?.value === "(") {
          const castTok = this.advance();
          this.consumeSymbol("(");
          const expr = this.parseExpression();
          this.consumeKeyword(
            "AS" /* As */,
            "\u0412 \u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u041A\u0410\u041A"
          );
          const typeExpr = this.parseExpression();
          this.consumeSymbol(")");
          return {
            type: "FunctionCall",
            name: castTok.raw.toUpperCase() === "CAST" ? "CAST" : "\u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C",
            args: [expr, typeExpr]
          };
        }
        if (this.peek(1)?.value === "(") {
          const funcName = this.advance().raw;
          this.consumeSymbol("(");
          const args = [];
          if (!this.checkSymbol(")")) {
            do {
              args.push(this.parseExpression());
            } while (this.matchSymbol(","));
          }
          this.consumeSymbol(")");
          return {
            type: "FunctionCall",
            name: funcName,
            args
          };
        }
        return this.parseIdentifierOrCompound();
      }
      this.fail("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u0435");
    }
    parseIdentifierOrCompound() {
      const parts = [this.consumeTemplateName()];
      while (this.checkSymbol(".") && this.peek(1)?.value !== "(") {
        this.advance();
        if (this.matchSymbol("*")) {
          parts.push("*");
          break;
        }
        this.expectName("\u041F\u043E\u0441\u043B\u0435 \u0442\u043E\u0447\u043A\u0438 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0438\u043C\u044F", true);
        parts.push(this.consumeTemplateName());
      }
      if (parts.length === 1) {
        return { type: "Identifier", name: parts[0] };
      }
      return { type: "CompoundIdentifier", parts };
    }
    parseCompoundName() {
      const parts = [this.consumeTemplateName()];
      while (this.matchSymbol(".")) {
        this.expectName("\u041F\u043E\u0441\u043B\u0435 \u0442\u043E\u0447\u043A\u0438 \u043E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0438\u043C\u044F", true);
        parts.push(this.consumeTemplateName());
      }
      return parts.join(".");
    }
    /**
     * A name, possibly assembled from pieces written without spaces:
     * Префикс%Имя%, %ИмяТаблицы%%Суффикс%, ВТ#Номер. Pieces are glued only
     * when they touch, so the text is reproduced exactly.
     */
    consumeTemplateName() {
      let name = this.consumeNamePiece();
      for (; ; ) {
        const previous = this.previous(), next = this.peek(), after = this.peek(1);
        if (!next || !previous || next.offset !== previous.offset + previous.raw.length) break;
        const nameToken = (token) => !!token && ["Identifier" /* Identifier */, "Keyword" /* Keyword */, "NumberLiteral" /* NumberLiteral */].includes(token.type);
        const template = (next.value === "%" || next.value === "#") && next.type !== "StringLiteral" /* StringLiteral */ && nameToken(after);
        const tail = (next.type === "Identifier" /* Identifier */ || next.type === "NumberLiteral" /* NumberLiteral */) && /[%#]/.test(name);
        if (!template && !tail) break;
        name += this.consumeNamePiece();
      }
      if (/[%#]/.test(name)) this.runtimeTemplate = true;
      return name;
    }
    /** A standalone substitution where a clause may end: %Отбор%, &ТекстУсловия. */
    isTemplateFragment() {
      const token = this.peek();
      if (!token) return false;
      if (token.type === "Parameter" /* Parameter */) return true;
      return this.checkSymbol("%") && !!this.peek(1) && ["Identifier" /* Identifier */, "Keyword" /* Keyword */, "NumberLiteral" /* NumberLiteral */].includes(this.peek(1).type);
    }
    consumeFragment() {
      if (this.peek()?.type === "Parameter" /* Parameter */) {
        let raw = "&" + this.advance().value;
        while (this.checkSymbol("%")) raw += this.consumeTemplateName();
        return raw;
      }
      return this.consumeTemplateName();
    }
    consumeNamePiece() {
      if (this.peek()?.type === "Parameter" /* Parameter */) {
        this.runtimeTemplate = true;
        return "&" + this.advance().value;
      }
      if (this.matchSymbol("#")) {
        this.runtimeTemplate = true;
        return "#" + this.consumeIdentifierOrKeyword();
      }
      if (this.matchSymbol("%")) {
        this.runtimeTemplate = true;
        const token = this.peek();
        if (!token || !["NumberLiteral" /* NumberLiteral */, "Identifier" /* Identifier */, "Keyword" /* Keyword */].includes(token.type))
          this.fail("\u041F\u043E\u0441\u043B\u0435 % \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043D\u043E\u043C\u0435\u0440 \u0438\u043B\u0438 \u0438\u043C\u044F \u043F\u043E\u0434\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0438");
        if (token.type === "NumberLiteral" /* NumberLiteral */ && !/^\d+$/.test(token.value))
          this.fail("\u041D\u043E\u043C\u0435\u0440 \u043F\u043E\u0434\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0438 \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u0446\u0435\u043B\u044B\u043C");
        this.advance();
        return "%" + token.raw + (this.matchSymbol("%") ? "%" : "");
      }
      return this.consumeIdentifierOrKeyword();
    }
    // --- HELPER UTILITIES ---
    isSectionKeyword(tok) {
      if (!tok || tok.type !== "Keyword" /* Keyword */) {
        return false;
      }
      const kw = tok.value;
      return kw === "FROM" /* From */ || kw === "INTO" /* Into */ || kw === "INDEX" /* Index */ || kw === "WHERE" /* Where */ || kw === "GROUP" /* Group */ || kw === "HAVING" /* Having */ || kw === "UNION" /* Union */ || kw === "ORDER" /* Order */ || kw === "TOTALS" /* Totals */ || kw === "AUTOORDER" /* Autoorder */ || kw === "FOR UPDATE" /* ForUpdate */ || kw === "SELECT" /* Select */ || kw === "DROP" /* Drop */;
    }
    isTableIdentifierStart() {
      const tok = this.peek();
      if (!tok) {
        return false;
      }
      if (tok.type === "Identifier" /* Identifier */) {
        return true;
      }
      if (tok.type === "Keyword" /* Keyword */ && !this.isSectionKeyword(tok)) {
        return true;
      }
      return false;
    }
    matchOnOrBy() {
      return this.matchKeyword("ON" /* On */) || this.matchKeyword("BY" /* By */);
    }
    checkOnOrBy() {
      return this.checkKeyword("ON" /* On */) || this.checkKeyword("BY" /* By */);
    }
    isAtEnd() {
      const tok = this.peek();
      return !tok || tok.type === "EOF" /* EOF */;
    }
    peek(n = 0) {
      return this.tokens[this.pos + n];
    }
    previous() {
      return this.tokens[this.pos - 1];
    }
    advance() {
      if (!this.isAtEnd()) {
        this.pos++;
      }
      return this.previous();
    }
    check(type, value) {
      const tok = this.peek();
      if (!tok || tok.type !== type) {
        return false;
      }
      if (value !== void 0) {
        return tok.value === value;
      }
      return true;
    }
    checkKeyword(kw) {
      const tok = this.peek();
      return Boolean(tok && tok.type === "Keyword" /* Keyword */ && tok.value === kw);
    }
    matchKeyword(kw) {
      if (this.checkKeyword(kw)) {
        this.advance();
        return true;
      }
      return false;
    }
    isReserved(tok) {
      return !!tok && tok.type === "Keyword" /* Keyword */ && RESERVED_KEYWORDS.has(tok.value);
    }
    /** A name (alias, temporary table, path part) cannot be a reserved word. */
    expectName(message = "\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0438\u043C\u044F", afterDot = false) {
      const tok = this.peek();
      const name = !!tok && (tok.type === "Identifier" /* Identifier */ || tok.type === "Keyword" /* Keyword */ || tok.type === "Parameter" /* Parameter */ || tok.value === "%" || tok.value === "#");
      if (!name || (afterDot ? tok.type === "Keyword" /* Keyword */ && NOT_AFTER_DOT_KEYWORDS.has(tok.value) : this.isReserved(tok))) this.fail(message, tok);
    }
    // The unclosed bracket a missing «)» belongs to.
    openBracketBefore() {
      let depth = 0;
      for (let i = this.pos - 1; i >= 0; i--) {
        const tok = this.tokens[i];
        if (tok.type !== "Symbol" /* Symbol */ && tok.type !== "Operator" /* Operator */) continue;
        if (tok.value === ")") depth++;
        else if (tok.value === "(") {
          if (!depth) return tok;
          depth--;
        }
      }
      return void 0;
    }
    /** Throws the message with the token the parser stopped at: «Х», строка N, колонка M. */
    fail(message, tok = this.peek(), label = "\u041F\u043E\u043B\u0443\u0447\u0435\u043D\u043E") {
      const located = tok && tok.line > 0;
      const got = !tok || tok.type === "EOF" /* EOF */ ? "\u043A\u043E\u043D\u0435\u0446 \u0442\u0435\u043A\u0441\u0442\u0430" : `\xAB${tok.raw}\xBB`;
      const error = new Error(located ? `${message}. ${label} ${got}, \u0441\u0442\u0440\u043E\u043A\u0430 ${tok.line}, \u043A\u043E\u043B\u043E\u043D\u043A\u0430 ${tok.column}` : `${message}. ${label} ${got}`);
      error.sdblParse = true;
      if (located) {
        error.sdblLine = tok.line;
        error.sdblColumn = tok.column;
        error.sdblLength = tok.type === "EOF" /* EOF */ ? 0 : tok.raw.length;
      }
      throw error;
    }
    consumeKeyword(kw, errorMsg) {
      if (this.checkKeyword(kw)) {
        return this.advance();
      }
      const tok = this.peek();
      this.fail(errorMsg, tok);
    }
    checkSymbol(sym) {
      const tok = this.peek();
      if (!tok) {
        return false;
      }
      return (tok.type === "Symbol" /* Symbol */ || tok.type === "Operator" /* Operator */) && tok.value === sym;
    }
    matchSymbol(sym) {
      if (this.checkSymbol(sym)) {
        this.advance();
        return true;
      }
      return false;
    }
    consumeSymbol(sym, errorMsg = `\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \xAB${sym}\xBB`) {
      if (this.checkSymbol(sym)) {
        return this.advance();
      }
      const tok = this.peek();
      const open = sym === ")" ? this.openBracketBefore() : void 0;
      if (open && (!tok || tok.type === "EOF" /* EOF */))
        this.fail(`\u041D\u0435 \u0437\u0430\u043A\u0440\u044B\u0442\u0430 \u0441\u043A\u043E\u0431\u043A\u0430: ${errorMsg[0].toLowerCase()}${errorMsg.slice(1)}`, open, "\u041E\u0442\u043A\u0440\u044B\u0442\u0430");
      if (open) this.fail(`${errorMsg} (\u0441\u043A\u043E\u0431\u043A\u0430 \u043E\u0442\u043A\u0440\u044B\u0442\u0430 \u0432 \u0441\u0442\u0440\u043E\u043A\u0435 ${open.line}, \u043A\u043E\u043B\u043E\u043D\u043A\u0435 ${open.column})`, tok);
      this.fail(errorMsg, tok);
    }
    consumeIdentifierOrKeyword() {
      const tok = this.peek();
      if (tok && (tok.type === "Identifier" /* Identifier */ || tok.type === "Keyword" /* Keyword */)) {
        this.advance();
        return tok.raw;
      }
      this.fail("\u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0438\u043C\u044F", tok);
    }
    consume(type, errorMsg) {
      if (this.check(type)) {
        return this.advance();
      }
      const tok = this.peek();
      this.fail(errorMsg, tok);
    }
  };

  // vendor/cdt41-query-builder/sdbl/sdblFormatter.ts
  var DEFAULT_INDENT = "	";
  var DEFAULT_NEWLINE = "\n";
  function formatSdbl(pkg, options) {
    const indent = options?.indent ?? DEFAULT_INDENT;
    const newline = options?.newline ?? DEFAULT_NEWLINE;
    const statements = pkg.queries.map((query) => formatStatement(query, indent, newline));
    return withSeparators(restoreComments(statements.join(`${newline};${newline}${newline}`), pkg, statements), newline);
  }
  var SEPARATOR = "/".repeat(80);
  function withSeparators(text, newline) {
    const lines = text.split(newline);
    for (let i = 0; i < lines.length; i++) {
      if (lines[i] !== ";" || lines[i + 1] !== "") continue;
      const next = lines.findIndex((line, k) => k > i && line.trim() !== "");
      if (next >= 0 && !/^\s*\/{4,}\s*$/.test(lines[next])) lines.splice(i + 2, 0, SEPARATOR);
    }
    return lines.join(newline);
  }
  function formatStatement(stmt, indent, newline) {
    if (stmt.type === "DropTable") {
      return formatDropTable(stmt);
    }
    return formatSelect(stmt, indent, newline);
  }
  function formatDropTable(stmt) {
    return `\u0423\u041D\u0418\u0427\u0422\u041E\u0416\u0418\u0422\u042C ${stmt.tableName}`;
  }
  function normalizeUnionColumns(stmt) {
    if (hasRuntimeColumns(stmt) || stmt.unions?.some((u) => hasRuntimeColumns(u.statement))) return;
    if (!stmt.unions || stmt.unions.length === 0) {
      return;
    }
    let maxCols = stmt.fields ? stmt.fields.length : 0;
    for (const u of stmt.unions) {
      if (u.statement && u.statement.fields && u.statement.fields.length > maxCols) {
        maxCols = u.statement.fields.length;
      }
    }
    if (maxCols === 0) {
      return;
    }
    if (!stmt.fields) {
      stmt.fields = [];
    }
    const colAliases = [];
    for (let colIdx = 0; colIdx < maxCols; colIdx++) {
      let alias = "";
      if (stmt.fields[colIdx]) {
        alias = stmt.fields[colIdx].alias || (typeof stmt.fields[colIdx].expression === "string" ? stmt.fields[colIdx].expression : formatExpression(stmt.fields[colIdx].expression));
      }
      if (!alias || alias === "NULL") {
        for (const u of stmt.unions) {
          const uFields = u.statement && u.statement.fields;
          if (uFields && uFields[colIdx]) {
            alias = uFields[colIdx].alias || (typeof uFields[colIdx].expression === "string" ? uFields[colIdx].expression : formatExpression(uFields[colIdx].expression));
            if (alias && alias !== "NULL") {
              break;
            }
          }
        }
      }
      if (!alias || alias === "NULL") {
        alias = `\u041F\u043E\u043B\u0435${colIdx + 1}`;
      }
      colAliases.push(alias);
    }
    while (stmt.fields.length < maxCols) {
      const colIdx = stmt.fields.length;
      stmt.fields.push({
        expression: { type: "Literal", valueType: "null", value: null, raw: "NULL" },
        alias: colAliases[colIdx]
      });
    }
    for (const u of stmt.unions) {
      if (!u.statement) {
        u.statement = { type: "Select", fields: [], from: [] };
      }
      if (!u.statement.fields) {
        u.statement.fields = [];
      }
      while (u.statement.fields.length < maxCols) {
        u.statement.fields.push({
          expression: { type: "Literal", valueType: "null", value: null, raw: "NULL" }
        });
      }
    }
  }
  function formatSelect(stmt, indent, newline) {
    if (stmt.unions && stmt.unions.length > 0) {
      normalizeUnionColumns(stmt);
    }
    const lines = [];
    const extras = (after) => lines.push(...(stmt.extensions || []).filter((x) => x.after === after).map((x) => x.raw));
    extras("beforeSelect");
    const selectParts = ["\u0412\u042B\u0411\u0420\u0410\u0422\u042C"];
    if (stmt.allowed) {
      selectParts.push("\u0420\u0410\u0417\u0420\u0415\u0428\u0415\u041D\u041D\u042B\u0415");
    }
    if (stmt.distinct) {
      selectParts.push("\u0420\u0410\u0417\u041B\u0418\u0427\u041D\u042B\u0415");
    }
    if (stmt.top !== void 0) {
      selectParts.push(`\u041F\u0415\u0420\u0412\u042B\u0415 ${stmt.top}`);
    }
    lines.push(selectParts.join(" "));
    if (stmt.fields && stmt.fields.length > 0) {
      for (let i = 0; i < stmt.fields.length; i++) {
        const field = stmt.fields[i];
        const exprStr = typeof field.expression === "string" ? field.expression : layExpression(field.expression, { line: 1, base: 1, anchor: 1 }, indent, newline);
        const aliasStr = field.alias ? ` \u041A\u0410\u041A ${field.alias}` : "";
        const comma = i < stmt.fields.length - 1 ? "," : "";
        lines.push(`${indent}${exprStr}${aliasStr}${comma}`);
      }
    } else {
      lines.push(`${indent}*`);
    }
    extras("afterFields");
    if (stmt.into) {
      lines.push(`\u041F\u041E\u041C\u0415\u0421\u0422\u0418\u0422\u042C ${stmt.into}`);
    }
    extras("afterInto");
    const normalizedFrom = stmt.from ? normalizeFromClauses(stmt.from) : void 0;
    if (normalizedFrom && normalizedFrom.length > 0) {
      lines.push("\u0418\u0417");
      for (let i = 0; i < normalizedFrom.length; i++) {
        const fromClause = normalizedFrom[i];
        const srcStr = formatTableOrSubquery(fromClause.source, indent, newline, indent);
        const aliasStr = fromClause.alias ? ` \u041A\u0410\u041A ${fromClause.alias}` : "";
        const hasJoins = Boolean(fromClause.joins && fromClause.joins.length > 0);
        const fromComma = i < normalizedFrom.length - 1 && !hasJoins ? "," : "";
        lines.push(`${indent}${srcStr}${aliasStr}${fromComma}`);
        if (fromClause.joins?.some((j) => j.optional)) {
          fromClause.joins.forEach((j, index) => {
            const text = getJoinKeyword(j.joinType) + " " + formatTableOrSubquery(j.source, indent, newline, indent + indent, true) + (j.alias ? " \u041A\u0410\u041A " + j.alias : "") + newline + indent + indent + layJoinConditions([j.on], 2, indent, newline, [fromClause.alias, j.alias]);
            lines.push(indent + indent + (j.optional ? "{" : "") + text + (j.optionalEnd ? "}" : "") + (index === fromClause.joins.length - 1 && i < normalizedFrom.length - 1 ? "," : ""));
          });
        } else if (fromClause.joins && fromClause.joins.length > 0) {
          const groupedJoins = [];
          for (const join of fromClause.joins) {
            const joinKw = getJoinKeyword(join.joinType);
            const joinSrc = formatTableOrSubquery(join.source, indent, newline, indent + indent, true);
            const joinAlias = join.alias ? ` \u041A\u0410\u041A ${join.alias}` : "";
            const condStr = formatExpression(join.on, indent, newline);
            const substituted = /^&|[%#]/.test(joinSrc);
            const existing = substituted ? void 0 : groupedJoins.find(
              (g) => g.joinKw === joinKw && g.joinSrc === joinSrc && g.joinAlias === joinAlias
            );
            if (existing) {
              existing.conditions.push({ str: condStr, expr: join.on });
            } else {
              groupedJoins.push({
                joinKw,
                joinSrc,
                joinAlias,
                conditions: [{ str: condStr, expr: join.on }]
              });
            }
          }
          for (let j = 0; j < groupedJoins.length; j++) {
            const g = groupedJoins[j];
            const isLastJoin = j === groupedJoins.length - 1;
            const joinComma = isLastJoin && i < normalizedFrom.length - 1 ? "," : "";
            lines.push(`${indent}${indent}${g.joinKw} ${g.joinSrc}${g.joinAlias}`);
            lines.push(
              `${indent}${indent}${layJoinConditions(g.conditions.map((c) => c.expr ?? c.str), 2, indent, newline, [fromClause.alias, g.joinAlias.replace(" \u041A\u0410\u041A ", "")])}${joinComma}`
            );
          }
        }
      }
    }
    extras("afterFrom");
    if (stmt.where) {
      lines.push("\u0413\u0414\u0415");
      const conditions = flattenConditions(stmt.where);
      const isAndChain = conditions.some((c) => c.op === "\u0418");
      for (const cond of conditions) {
        const condExprStr = layCondition(cond.expr, indent, newline, isAndChain);
        if (cond.op) {
          lines.push(`${indent}${cond.op} ${condExprStr}`);
        } else {
          lines.push(`${indent}${condExprStr}`);
        }
      }
    }
    extras("afterWhere");
    if (stmt.groupBy && stmt.groupBy.length > 0) {
      lines.push("", "\u0421\u0413\u0420\u0423\u041F\u041F\u0418\u0420\u041E\u0412\u0410\u0422\u042C \u041F\u041E");
      for (let i = 0; i < stmt.groupBy.length; i++) {
        const comma = i < stmt.groupBy.length - 1 ? "," : "";
        lines.push(
          `${indent}${layExpression(stmt.groupBy[i], { line: 1, base: 1, anchor: 1 }, indent, newline)}${comma}`
        );
      }
    }
    extras("afterGroupBy");
    if (stmt.having) {
      lines.push("", "\u0418\u041C\u0415\u042E\u0429\u0418\u0415");
      const conditions = flattenConditions(stmt.having);
      const isAndChain = conditions.some((c) => c.op === "\u0418");
      for (const cond of conditions) {
        const condExprStr = layCondition(cond.expr, indent, newline, isAndChain);
        if (cond.op) {
          lines.push(`${indent}${cond.op} ${condExprStr}`);
        } else {
          lines.push(`${indent}${condExprStr}`);
        }
      }
    }
    extras("afterHaving");
    if (stmt.indexSets?.length) {
      lines.push("", "\u0418\u041D\u0414\u0415\u041A\u0421\u0418\u0420\u041E\u0412\u0410\u0422\u042C \u041F\u041E \u041D\u0410\u0411\u041E\u0420\u0410\u041C");
      lines.push("(" + stmt.indexSets.map((set) => "(" + set.join(", ") + ")").join(", ") + ")");
    } else if (stmt.indexBy && stmt.indexBy.length > 0) {
      lines.push("", "\u0418\u041D\u0414\u0415\u041A\u0421\u0418\u0420\u041E\u0412\u0410\u0422\u042C \u041F\u041E");
      for (let i = 0; i < stmt.indexBy.length; i++) {
        const comma = i < stmt.indexBy.length - 1 ? "," : "";
        lines.push(`${indent}${stmt.indexBy[i]}${comma}`);
      }
    }
    extras("afterIndex");
    if (stmt.unions && stmt.unions.length > 0) {
      for (const union of stmt.unions) {
        lines.push("");
        lines.push(
          union.unionType === "UnionAll" ? "\u041E\u0411\u042A\u0415\u0414\u0418\u041D\u0418\u0422\u042C \u0412\u0421\u0415" : "\u041E\u0411\u042A\u0415\u0414\u0418\u041D\u0418\u0422\u042C"
        );
        lines.push("");
        lines.push(formatSelect(union.statement, indent, newline));
      }
    }
    extras("afterUnions");
    if (stmt.orderBy && stmt.orderBy.length > 0) {
      lines.push("", "\u0423\u041F\u041E\u0420\u042F\u0414\u041E\u0427\u0418\u0422\u042C \u041F\u041E");
      for (let i = 0; i < stmt.orderBy.length; i++) {
        const orderItem = stmt.orderBy[i];
        let itemStr = layExpression(orderItem.expression, { line: 1, base: 1, anchor: 1 }, indent, newline);
        if (orderItem.hierarchy) {
          itemStr += " \u0418\u0415\u0420\u0410\u0420\u0425\u0418\u042F";
        }
        if (orderItem.direction === "Asc") {
          itemStr += " \u0412\u041E\u0417\u0420";
        } else if (orderItem.direction === "Desc") {
          itemStr += " \u0423\u0411\u042B\u0412";
        }
        const comma = i < stmt.orderBy.length - 1 ? "," : "";
        lines.push(`${indent}${itemStr}${comma}`);
      }
    }
    if (stmt.autoOrder) {
      lines.push("\u0410\u0412\u0422\u041E\u0423\u041F\u041E\u0420\u042F\u0414\u041E\u0427\u0418\u0412\u0410\u041D\u0418\u0415");
    }
    extras("afterOrderBy");
    if (!stmt.into && stmt.totals && (stmt.totals.overall || stmt.totals.fields && stmt.totals.fields.length > 0 || stmt.totals.by && stmt.totals.by.length > 0)) {
      lines.push(...formatTotals(stmt.totals, indent, newline));
    }
    extras("afterTotals");
    if (stmt.forUpdate) {
      if (stmt.forUpdateTables && stmt.forUpdateTables.length > 0) {
        lines.push(`\u0414\u041B\u042F \u0418\u0417\u041C\u0415\u041D\u0415\u041D\u0418\u042F ${stmt.forUpdateTables.join(", ")}`);
      } else {
        lines.push("\u0414\u041B\u042F \u0418\u0417\u041C\u0415\u041D\u0415\u041D\u0418\u042F");
      }
    }
    extras("end");
    return lines.join(newline);
  }
  function formatTableOrSubquery(source, indent, newline, pad = "", joined = false) {
    if (source.type === "JoinedTable") {
      const inner = pad + indent;
      const text = source.clauses.map((c) => formatTableOrSubquery(c.source, indent, newline, inner) + (c.alias ? " \u041A\u0410\u041A " + c.alias : "") + (c.joins || []).map((j) => newline + inner + (j.optional ? "{" : "") + getJoinKeyword(j.joinType) + " " + formatTableOrSubquery(j.source, indent, newline, inner, true) + (j.alias ? " \u041A\u0410\u041A " + j.alias : "") + newline + inner + layJoinConditions([j.on], inner.length / indent.length, indent, newline, [c.alias, j.alias]) + (j.optionalEnd ? "}" : "")).join("")).join("," + newline + inner);
      return joined && source.clauses.length === 1 ? text : "(" + text + ")";
    }
    if (source.type === "Table") {
      let name = source.name;
      if (source.params !== void 0) {
        if (source.params.some(hasNestedQuery)) {
          const level = pad.length / indent.length + 2;
          name += "(" + source.params.map((p) => newline + indent.repeat(level) + layExpression(p, { line: level, base: level }, indent, newline)).join(",") + ")";
        } else {
          name += `(${source.params.map((p) => formatExpression(p, indent, newline)).join(", ")})`;
        }
      }
      return name;
    }
    const subqueryStr = formatSelect(source.query, indent, newline).split(newline).map((line, i) => i ? pad + line : line).join(newline);
    return `(${subqueryStr})`;
  }
  function hasNestedQuery(node) {
    if (!node || typeof node !== "object") return false;
    if (node.type === "In" && !Array.isArray(node.values)) return true;
    return Object.values(node).some((value) => Array.isArray(value) ? value.some(hasNestedQuery) : hasNestedQuery(value));
  }
  function getJoinKeyword(joinType) {
    switch (joinType) {
      case "Left":
        return "\u041B\u0415\u0412\u041E\u0415 \u0421\u041E\u0415\u0414\u0418\u041D\u0415\u041D\u0418\u0415";
      case "Right":
        return "\u041F\u0420\u0410\u0412\u041E\u0415 \u0421\u041E\u0415\u0414\u0418\u041D\u0415\u041D\u0418\u0415";
      case "Full":
        return "\u041F\u041E\u041B\u041D\u041E\u0415 \u0421\u041E\u0415\u0414\u0418\u041D\u0415\u041D\u0418\u0415";
      case "Inner":
        return "\u0412\u041D\u0423\u0422\u0420\u0415\u041D\u041D\u0415\u0415 \u0421\u041E\u0415\u0414\u0418\u041D\u0415\u041D\u0418\u0415";
    }
  }
  function formatTotals(totals, indent, newline) {
    const hasFields = Boolean(totals.fields && totals.fields.length > 0);
    const hasBy = Boolean(totals.by && totals.by.length > 0);
    const hasOverall = Boolean(totals.overall);
    if (!hasFields && !hasBy && !hasOverall) {
      return [];
    }
    const lines = ["\u0418\u0422\u041E\u0413\u0418"];
    if (totals.fields && totals.fields.length > 0) {
      for (let i = 0; i < totals.fields.length; i++) {
        const f = totals.fields[i];
        let fStr = formatExpression(f.expression, indent, newline);
        if (f.alias) {
          fStr += ` \u041A\u0410\u041A ${f.alias}`;
        }
        const comma = i < totals.fields.length - 1 ? "," : "";
        lines.push(`${indent}${fStr}${comma}`);
      }
    }
    lines.push("\u041F\u041E");
    const byItems = [];
    if (totals.overall) {
      byItems.push("\u041E\u0411\u0429\u0418\u0415");
    }
    if (totals.by) {
      for (const item of totals.by) {
        let bStr = formatExpression(item.expression, indent, newline);
        if (item.hierarchy) {
          if (item.hierarchyType === "OnlyHierarchy") {
            bStr += " \u0422\u041E\u041B\u042C\u041A\u041E \u0418\u0415\u0420\u0410\u0420\u0425\u0418\u042F";
          } else {
            bStr += " \u0418\u0415\u0420\u0410\u0420\u0425\u0418\u042F";
          }
        }
        const hasPeriods = item.periods !== false && Boolean(item.periods || item.period);
        if (hasPeriods && item.periodDefinition) {
          const def = item.periodDefinition;
          const pType = def.periodType ?? "";
          const fromStr = def.from ? formatExpression(def.from, indent, newline) : "";
          const toStr = def.to ? formatExpression(def.to, indent, newline) : "";
          let paramsStr = pType;
          if (toStr) {
            paramsStr += `, ${fromStr ? fromStr + ", " : ","}${toStr}`;
          } else if (fromStr) {
            paramsStr += `, ${fromStr},`;
          } else {
            paramsStr += ",,";
          }
          bStr += ` \u041F\u0415\u0420\u0418\u041E\u0414\u0410\u041C\u0418(${paramsStr})`;
        } else if (hasPeriods) {
          bStr += " \u041F\u0415\u0420\u0418\u041E\u0414\u0410\u041C\u0418";
        }
        if (item.alias) {
          bStr += ` \u041A\u0410\u041A ${item.alias}`;
        }
        byItems.push(bStr);
      }
    }
    for (let i = 0; i < byItems.length; i++) {
      const comma = i < byItems.length - 1 ? "," : "";
      lines.push(`${indent}${byItems[i]}${comma}`);
    }
    return lines;
  }
  function isOrOp(op) {
    const u = op.toUpperCase();
    return u === "OR" || u === "\u0418\u041B\u0418";
  }
  function isAndOp(op) {
    const u = op.toUpperCase();
    return u === "AND" || u === "\u0418";
  }
  function wrapConditionIfOr(cond) {
    const trimmed = cond.str.trim();
    if (trimmed.startsWith("(") && trimmed.endsWith(")")) {
      let depth = 0;
      let balanced = true;
      for (let i = 0; i < trimmed.length - 1; i++) {
        if (trimmed[i] === "(") {
          depth++;
        } else if (trimmed[i] === ")") {
          depth--;
        }
        if (depth === 0) {
          balanced = false;
          break;
        }
      }
      if (balanced) {
        return trimmed;
      }
    }
    if (cond.expr && cond.expr.type === "BinaryOp" && isOrOp(cond.expr.operator)) {
      return `(${trimmed})`;
    }
    let d = 0;
    let inQuote = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (ch === '"') {
        if (inQuote && i + 1 < trimmed.length && trimmed[i + 1] === '"') {
          i++;
        } else {
          inQuote = !inQuote;
        }
      } else if (!inQuote) {
        if (ch === "(") {
          d++;
        } else if (ch === ")") {
          d--;
        } else if (d === 0) {
          const rest = trimmed.substring(i);
          if (/^(?:ИЛИ|OR)(?:$|[^a-zA-Z0-9а-яА-ЯёЁ_])/i.test(rest)) {
            return `(${trimmed})`;
          }
        }
      }
    }
    return trimmed;
  }
  function flattenConditions(node, parentOp) {
    if (node.type === "BinaryOp" && (isAndOp(node.operator) || isOrOp(node.operator)) && !bracketed(node)) {
      if (parentOp && isAndOp(parentOp) && isOrOp(node.operator)) {
        return [{ expr: node }];
      }
      if (parentOp && isOrOp(parentOp) && isAndOp(node.operator)) {
        return [{ expr: node }];
      }
      const currentOp = node.operator;
      const leftItems = flattenConditions(node.left, currentOp);
      const rightOp = isAndOp(currentOp) ? "\u0418" : "\u0418\u041B\u0418";
      if (node.right.type === "BinaryOp" && (isAndOp(currentOp) && isAndOp(node.right.operator) || isOrOp(currentOp) && isOrOp(node.right.operator))) {
        const rightItems = flattenConditions(node.right, currentOp);
        return [
          ...leftItems,
          { op: rightOp, expr: rightItems[0].expr },
          ...rightItems.slice(1)
        ];
      }
      return [...leftItems, { op: rightOp, expr: node.right }];
    }
    return [{ expr: node }];
  }
  function getOperatorPrecedence(expr) {
    switch (expr.type) {
      case "Identifier":
      case "CompoundIdentifier":
      case "Literal":
      case "Parameter":
      case "FunctionCall":
      case "Aggregate":
      case "CaseWhen":
      case "RawExpression":
      case "Tuple":
      case "MemberAccess":
      case "TableProjection":
      case "AnnotatedExpression":
        return 100;
      case "UnaryOp":
        return expr.operator === "NOT" ? 40 : 80;
      case "BinaryOp": {
        const op = expr.operator.toUpperCase();
        if (op === "*" || op === "/") {
          return 70;
        }
        if (op === "+" || op === "-") {
          return 60;
        }
        if (op === "=" || op === "<>" || op === "<" || op === "<=" || op === ">" || op === ">=" || op === "REFS" || op === "IS NULL" || op === "IS NOT NULL") {
          return 50;
        }
        if (op === "AND" || op === "\u0418") {
          return 30;
        }
        if (op === "OR" || op === "\u0418\u041B\u0418") {
          return 20;
        }
        return 50;
      }
      case "In":
      case "Between":
      case "Like":
        return 50;
      default:
        return 100;
    }
  }
  function caseOperand(expr, indent, newline) {
    if (!expr.simple || !expr.cases.length) return void 0;
    let operand;
    for (const c of expr.cases) {
      if (c.when.type !== "BinaryOp" || c.when.operator !== "=") return void 0;
      const left = formatExpression(c.when.left, indent, newline);
      if (operand !== void 0 && left !== operand) return void 0;
      operand = left;
    }
    return operand;
  }
  function caseValue(when, operand, indent, newline) {
    return operand !== void 0 && when.type === "BinaryOp" ? formatExpression(when.right, indent, newline) : formatExpression(when, indent, newline);
  }
  function chainDepth(expr) {
    if (typeof expr !== "object" || !expr || expr.type !== "BinaryOp") return 0;
    const op = expr.operator.toUpperCase();
    if (!isAndOp(op) && !isOrOp(op)) return 0;
    const operand = (node) => node.type === "BinaryOp" && node.operator.toUpperCase() === op && !bracketed(node) ? Math.max(operand(node.left), operand(node.right)) : chainDepth(node);
    return 1 + Math.max(operand(expr.left), operand(expr.right));
  }
  function bracketed(expr) {
    return typeof expr === "object" && !!expr && expr._parens === true;
  }
  function lastLevel(text, at, indent, newline) {
    const cut = text.lastIndexOf(newline);
    if (cut < 0) return at.line;
    let level = 0;
    for (let i = cut + newline.length; text.startsWith(indent, i); i += indent.length) level++;
    return level;
  }
  function layExpression(expr, at, indent, newline, parentPrecedence = 0, keepBrackets = false) {
    if (typeof expr === "string") return expr;
    if (!expr || typeof expr !== "object") return "";
    const text = layExpressionCore(expr, at, indent, newline);
    return getOperatorPrecedence(expr) < parentPrecedence || keepBrackets && bracketed(expr) ? `(${text})` : text;
  }
  function layExpressionCore(expr, at, indent, newline) {
    const pad = (level) => indent.repeat(level);
    const after = (text, deeper = true) => {
      const line = lastLevel(text, at, indent, newline);
      return { line, base: at.base + (deeper ? 1 : 0) };
    };
    const list = (items, start) => {
      let text = start;
      items.forEach((item, i) => {
        text += (i ? ", " : "") + layExpression(item, after(text), indent, newline);
      });
      return text;
    };
    switch (expr.type) {
      case "CaseWhen": {
        const b = at.base;
        const operand = caseOperand(expr, indent, newline);
        const lines = [operand === void 0 ? "\u0412\u042B\u0411\u041E\u0420" : "\u0412\u042B\u0411\u041E\u0420 " + operand];
        for (const c of expr.cases) {
          const when = operand !== void 0 && c.when.type === "BinaryOp" ? c.when.right : c.when;
          lines.push(`${pad(b + 1)}\u041A\u041E\u0413\u0414\u0410 ${layExpression(when, { line: b + 1, base: b + 2 }, indent, newline)}`);
          lines.push(`${pad(b + 2)}\u0422\u041E\u0413\u0414\u0410 ${layExpression(c.then, { line: b + 2, base: b + 3 }, indent, newline)}`);
        }
        if (expr.else) {
          lines.push(`${pad(b + 1)}\u0418\u041D\u0410\u0427\u0415 ${layExpression(expr.else, { line: b + 1, base: b + 2 }, indent, newline)}`);
        }
        lines.push(`${pad(b)}\u041A\u041E\u041D\u0415\u0426`);
        return lines.join(newline);
      }
      case "BinaryOp": {
        const op = expr.operator.toUpperCase();
        const and = isAndOp(op);
        if (and || isOrOp(op)) {
          const items = [];
          const collect = (node) => {
            if (node.type === "BinaryOp" && node.operator.toUpperCase() === op && (node === expr || !bracketed(node))) {
              collect(node.left);
              collect(node.right);
            } else items.push(node);
          };
          collect(expr);
          const level = at.anchor !== void 0 ? at.anchor + 2 - (chainDepth(expr) - 1) : at.chain ?? at.line + 2;
          const word2 = and ? "\u0418" : "\u0418\u041B\u0418";
          const precedence2 = and ? 31 : 21;
          const inner = at.anchor !== void 0 ? { base: level, anchor: at.anchor } : { base: level, chain: level + 1 };
          let text = layExpression(items[0], { line: at.line, ...inner }, indent, newline, precedence2, true);
          for (const item of items.slice(1)) {
            text += `${newline}${pad(level)}${word2} ${layExpression(item, { line: level, ...inner }, indent, newline, precedence2, true)}`;
          }
          return text;
        }
        let precedence = 50;
        if (op === "*" || op === "/") precedence = 70;
        else if (op === "+" || op === "-") precedence = 60;
        const left = layExpression(expr.left, { line: at.line, base: at.base }, indent, newline, precedence);
        if (op === "IS NULL") return `${left} \u0415\u0421\u0422\u042C NULL`;
        if (op === "IS NOT NULL") return `${left} \u0415\u0421\u0422\u042C \u041D\u0415 NULL`;
        const word = op === "REFS" ? "\u0421\u0421\u042B\u041B\u041A\u0410" : expr.operator;
        const start = `${left} ${word} `;
        return start + layExpression(expr.right, after(start, false), indent, newline, op === "REFS" ? 50 : precedence + 1);
      }
      case "UnaryOp": {
        const not = expr.operator.toUpperCase() === "NOT";
        const start = not ? "\u041D\u0415 " : expr.operator;
        return start + layExpression(expr.operand, after(start, false), indent, newline, not ? 40 : 80);
      }
      case "FunctionCall": {
        const upperName = expr.name.toUpperCase();
        if (upperName === "\u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C" || upperName === "CAST") {
          const value = layExpression(expr.args[0], after("\u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C("), indent, newline);
          return `\u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C(${value} \u041A\u0410\u041A ${formatExpression(expr.args[1], indent, newline)})`;
        }
        return list(expr.args, `${expr.name}(`) + ")";
      }
      case "Aggregate": {
        const names = { Sum: "\u0421\u0423\u041C\u041C\u0410", Count: "\u041A\u041E\u041B\u0418\u0427\u0415\u0421\u0422\u0412\u041E", Avg: "\u0421\u0420\u0415\u0414\u041D\u0415\u0415", Min: "\u041C\u0418\u041D\u0418\u041C\u0423\u041C", Max: "\u041C\u0410\u041A\u0421\u0418\u041C\u0423\u041C" };
        const start = `${names[expr.aggregateType]}(${expr.distinct ? "\u0420\u0410\u0417\u041B\u0418\u0427\u041D\u042B\u0415 " : ""}`;
        return start + layExpression(expr.expression, after(start), indent, newline) + ")";
      }
      case "In": {
        const left = layExpression(expr.expression, { line: at.line, base: at.base }, indent, newline, 50);
        const word = `${expr.not ? "\u041D\u0415 " : ""}${expr.inHierarchy ? "\u0412 \u0418\u0415\u0420\u0410\u0420\u0425\u0418\u0418" : "\u0412"}`;
        if (Array.isArray(expr.values)) return list(expr.values, `${left} ${word} (`) + ")";
        const inner = pad(at.base + 1);
        const query = formatSelect(expr.values, indent, newline).split(newline).map((line) => inner + line).join(newline);
        return `${left} ${word}${newline}${inner}(${query.slice(inner.length)})`;
      }
      default:
        return formatExpression(expr, indent, newline);
    }
  }
  function layCondition(expr, indent, newline, inAndChain) {
    if (expr.type === "In" && !expr.not && Array.isArray(expr.values) && expr.values.length === 1 && expr.values[0].type === "Parameter" && !bracketed(expr)) {
      const left = layExpression(expr.expression, { line: 1, base: 2, anchor: 1 }, indent, newline, 50);
      return `${left} ${expr.not ? "\u041D\u0415 " : ""}${expr.inHierarchy ? "\u0412 \u0418\u0415\u0420\u0410\u0420\u0425\u0418\u0418" : "\u0412"}(&${expr.values[0].name})`;
    }
    return layExpression(expr, { line: 1, base: 2, anchor: 1 }, indent, newline, inAndChain ? 31 : 0, true);
  }
  function layJoinConditions(conditions, level, indent, newline, tables) {
    const of = (node, alias) => node.type === "CompoundIdentifier" && node.parts.length > 1 && (!alias || node.parts[0].toUpperCase() === alias.toUpperCase());
    const link = (node) => node.type === "BinaryOp" && node.operator === "=" && of(node.left, tables[0]) && of(node.right, tables[1]);
    const items = [];
    const collect = (node) => {
      if (typeof node === "object" && node && node.type === "BinaryOp" && isAndOp(node.operator) && !bracketed(node)) {
        collect(node.left);
        collect(node.right);
      } else items.push(node);
    };
    conditions.forEach(collect);
    const at = { line: level + 1, base: level + 1 };
    return "\u041F\u041E " + items.map((item, i) => (i ? `${newline}${indent.repeat(level + 1)}\u0418 ` : "") + (typeof item === "string" ? wrapConditionIfOr({ str: item }) : link(item) && !bracketed(item) ? layExpression(item, i ? at : { line: level, base: level + 1 }, indent, newline) : "(" + layExpression(item, i ? at : { line: level, base: level + 1 }, indent, newline) + ")")).join("");
  }
  function formatExpression(expr, indent = DEFAULT_INDENT, newline = DEFAULT_NEWLINE) {
    if (typeof expr === "string") {
      return expr;
    }
    if (!expr || typeof expr !== "object") {
      return "";
    }
    return formatSubExpression(expr, 0, indent, newline);
  }
  function formatSubExpression(expr, parentPrecedence, indent, newline) {
    if (typeof expr === "string") {
      return expr;
    }
    if (!expr || typeof expr !== "object") {
      return "";
    }
    const currentPrecedence = getOperatorPrecedence(expr);
    const formatted = formatExpressionCore(expr, indent, newline);
    if (currentPrecedence < parentPrecedence) {
      return `(${formatted})`;
    }
    return formatted;
  }
  function formatExpressionCore(expr, indent, newline) {
    if (expr.type === "TableProjection") return formatExpression(expr.expression, indent, newline) + ".(" + expr.fields.map((f) => formatExpression(f.expression, indent, newline) + (f.alias ? " \u041A\u0410\u041A " + f.alias : "")).join(", ") + ")";
    if (expr.type === "AnnotatedExpression") return formatSubExpression(expr.expression, 50, indent, newline) + " " + expr.annotation;
    if (expr.type === "Tuple") return "(" + expr.items.map((x) => formatExpression(x, indent, newline)).join(", ") + ")";
    if (expr.type === "MemberAccess") {
      const inner = expr.expression;
      const bare = inner.type === "MemberAccess" || inner.type === "Identifier" || inner.type === "CompoundIdentifier" || inner.type === "FunctionCall" && (inner.name === "\u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C" || inner.name === "CAST");
      const text = formatSubExpression(inner, 100, indent, newline);
      return (bare || getOperatorPrecedence(inner) < 100 ? text : "(" + text + ")") + "." + expr.member;
    }
    switch (expr.type) {
      case "Identifier":
        return expr.name;
      case "CompoundIdentifier":
        return expr.parts.join(".");
      case "Parameter":
        return `&${expr.name}`;
      case "Literal": {
        switch (expr.valueType) {
          case "number":
            if (expr.raw) {
              return expr.raw;
            }
            return String(expr.value);
          case "boolean":
            return expr.value ? "\u0418\u0421\u0422\u0418\u041D\u0410" : "\u041B\u041E\u0416\u042C";
          case "null":
            if (expr.raw === "") {
              return "";
            }
            if (expr.value === void 0) {
              return "\u041D\u0415\u041E\u041F\u0420\u0415\u0414\u0415\u041B\u0415\u041D\u041E";
            }
            return "NULL";
          case "string":
            if (typeof expr.raw === "string" && expr.raw.startsWith('"') && expr.raw.endsWith('"')) {
              return expr.raw;
            }
            return `"${String(expr.value ?? "").replace(/"/g, '""')}"`;
          case "date":
            if (expr.raw) {
              return expr.raw;
            }
            return String(expr.value);
          default:
            return expr.raw ?? String(expr.value);
        }
      }
      case "FunctionCall": {
        const upperName = expr.name.toUpperCase();
        if (upperName === "\u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C" || upperName === "CAST") {
          const valExpr = formatExpression(expr.args[0], indent, newline);
          const typeExpr = formatExpression(expr.args[1], indent, newline);
          return `\u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C(${valExpr} \u041A\u0410\u041A ${typeExpr})`;
        }
        const argsStr = expr.args.map((arg) => formatExpression(arg, indent, newline)).join(", ");
        return `${expr.name}(${argsStr})`;
      }
      case "Aggregate": {
        let aggName;
        switch (expr.aggregateType) {
          case "Sum":
            aggName = "\u0421\u0423\u041C\u041C\u0410";
            break;
          case "Count":
            aggName = "\u041A\u041E\u041B\u0418\u0427\u0415\u0421\u0422\u0412\u041E";
            break;
          case "Avg":
            aggName = "\u0421\u0420\u0415\u0414\u041D\u0415\u0415";
            break;
          case "Min":
            aggName = "\u041C\u0418\u041D\u0418\u041C\u0423\u041C";
            break;
          case "Max":
            aggName = "\u041C\u0410\u041A\u0421\u0418\u041C\u0423\u041C";
            break;
        }
        const distinctStr = expr.distinct ? "\u0420\u0410\u0417\u041B\u0418\u0427\u041D\u042B\u0415 " : "";
        const innerStr = formatExpression(expr.expression, indent, newline);
        return `${aggName}(${distinctStr}${innerStr})`;
      }
      case "CaseWhen": {
        const operand = caseOperand(expr, indent, newline);
        const casesStr = expr.cases.map((c) => {
          const whenStr = caseValue(c.when, operand, indent, newline);
          const thenStr = formatExpression(c.then, indent, newline);
          return `\u041A\u041E\u0413\u0414\u0410 ${whenStr} \u0422\u041E\u0413\u0414\u0410 ${thenStr}`;
        }).join(" ");
        const elseStr = expr.else ? ` \u0418\u041D\u0410\u0427\u0415 ${formatExpression(expr.else, indent, newline)}` : "";
        return `\u0412\u042B\u0411\u041E\u0420 ${operand === void 0 ? "" : operand + " "}${casesStr}${elseStr} \u041A\u041E\u041D\u0415\u0426`;
      }
      case "BinaryOp": {
        const op = expr.operator.toUpperCase();
        if (op === "IS NULL") {
          const leftStr2 = formatSubExpression(expr.left, 50, indent, newline);
          return `${leftStr2} \u0415\u0421\u0422\u042C NULL`;
        }
        if (op === "IS NOT NULL") {
          const leftStr2 = formatSubExpression(expr.left, 50, indent, newline);
          return `${leftStr2} \u0415\u0421\u0422\u042C \u041D\u0415 NULL`;
        }
        if (op === "REFS") {
          const leftStr2 = formatSubExpression(expr.left, 50, indent, newline);
          const rightStr2 = formatSubExpression(expr.right, 50, indent, newline);
          return `${leftStr2} \u0421\u0421\u042B\u041B\u041A\u0410 ${rightStr2}`;
        }
        if (op === "AND" || op === "\u0418") {
          const leftStr2 = formatSubExpression(expr.left, 30, indent, newline);
          const rightStr2 = formatSubExpression(expr.right, 31, indent, newline);
          return `${leftStr2} \u0418 ${rightStr2}`;
        }
        if (op === "OR" || op === "\u0418\u041B\u0418") {
          const leftStr2 = formatSubExpression(expr.left, 20, indent, newline);
          const rightStr2 = formatSubExpression(expr.right, 21, indent, newline);
          return `${leftStr2} \u0418\u041B\u0418 ${rightStr2}`;
        }
        let prec = 50;
        if (expr.operator === "*" || expr.operator === "/") {
          prec = 70;
        } else if (expr.operator === "+" || expr.operator === "-") {
          prec = 60;
        }
        const leftStr = formatSubExpression(expr.left, prec, indent, newline);
        const rightStr = formatSubExpression(expr.right, prec + 1, indent, newline);
        return `${leftStr} ${expr.operator} ${rightStr}`;
      }
      case "UnaryOp": {
        const op = expr.operator.toUpperCase();
        if (op === "NOT") {
          const operandStr2 = formatSubExpression(expr.operand, 40, indent, newline);
          return `\u041D\u0415 ${operandStr2}`;
        }
        const operandStr = formatSubExpression(expr.operand, 80, indent, newline);
        return `${expr.operator}${operandStr}`;
      }
      case "In": {
        const leftStr = formatSubExpression(expr.expression, 50, indent, newline);
        const notStr = expr.not ? "\u041D\u0415 " : "";
        const hierStr = expr.inHierarchy ? "\u0412 \u0418\u0415\u0420\u0410\u0420\u0425\u0418\u0418" : "\u0412";
        let valuesStr;
        if (Array.isArray(expr.values)) {
          valuesStr = expr.values.map((v) => formatExpression(v, indent, newline)).join(", ");
        } else {
          valuesStr = formatSelect(expr.values, indent, newline);
        }
        return `${leftStr} ${notStr}${hierStr} (${valuesStr})`;
      }
      case "Between": {
        const leftStr = formatSubExpression(expr.expression, 50, indent, newline);
        const notStr = expr.not ? "\u041D\u0415 " : "";
        const fromStr = formatExpression(expr.from, indent, newline);
        const toStr = formatExpression(expr.to, indent, newline);
        return `${leftStr} ${notStr}\u041C\u0415\u0416\u0414\u0423 ${fromStr} \u0418 ${toStr}`;
      }
      case "Like": {
        const leftStr = formatSubExpression(expr.expression, 50, indent, newline);
        const notStr = expr.not ? "\u041D\u0415 " : "";
        const patStr = formatExpression(expr.pattern, indent, newline);
        const escStr = expr.escape ? ` \u0421\u041F\u0415\u0426\u0421\u0418\u041C\u0412\u041E\u041B ${formatExpression(expr.escape, indent, newline)}` : "";
        return `${leftStr} ${notStr}\u041F\u041E\u0414\u041E\u0411\u041D\u041E ${patStr}${escStr}`;
      }
      case "RawExpression":
        return expr.raw;
      default:
        return "";
    }
  }
  function formatToBslLiteral(pkg, options) {
    const text = typeof pkg === "string" ? pkg : formatSdbl(pkg, options);
    const lines = text.split(/\r?\n/);
    const formatted = lines.map((line, idx) => {
      const escaped = line.replace(/"/g, '""');
      return idx === 0 ? `"${escaped}` : `|${escaped}`;
    }).join("\n");
    return `${formatted}"`;
  }
  function extractParameters(pkg) {
    return extractParametersFromPackage(pkg);
  }

  // vendor/cdt41-query-builder/editor/bslQueryExtractor.ts
  var QUERY_KEYWORDS_REGEX = /(?:^|[^\p{L}\p{N}_])(ВЫБРАТЬ|SELECT|УНИЧТОЖИТЬ|DROP)(?=[^\p{L}\p{N}_]|$)/iu;
  function hasQueryKeywords(text) {
    return QUERY_KEYWORDS_REGEX.test(text);
  }
  function offsetToPosition(text, offset) {
    let line = 1;
    let column = 1;
    const clamped = Math.max(0, Math.min(offset, text.length));
    for (let i = 0; i < clamped; i++) {
      const ch = text[i];
      if (ch === "\r") {
        if (text[i + 1] === "\n") {
          i++;
        }
        line++;
        column = 1;
      } else if (ch === "\n") {
        line++;
        column = 1;
      } else {
        column++;
      }
    }
    return { line, column };
  }
  function cleanBslLiteral(rawLiteral) {
    let text = rawLiteral.trim();
    if (text.startsWith('"') && text.endsWith('"') && text.length >= 2) {
      text = text.slice(1, -1);
    }
    const lines = text.split(/\r?\n/);
    const cleanedLines = lines.map((line, index) => index > 0 && /^[ \t]*\/\//.test(line) ? "" : line.replace(/^[ \t]*\|/, ""));
    return cleanedLines.join("\n").replace(/""/g, '"');
  }
  function findBslLiterals(text) {
    const spans = [];
    const len = text.length;
    let i = 0;
    while (i < len) {
      const ch = text[i];
      if (ch === "/" && text[i + 1] === "/") {
        i += 2;
        while (i < len && text[i] !== "\r" && text[i] !== "\n") {
          i++;
        }
        continue;
      }
      if (ch === '"') {
        const start = i;
        i++;
        while (i < len) {
          if (text[i] === '"') {
            if (text[i + 1] === '"') {
              i += 2;
            } else {
              i++;
              break;
            }
          } else if (text[i] === "\r" || text[i] === "\n") {
            if (text[i] === "\r" && text[i + 1] === "\n") {
              i += 2;
            } else {
              i++;
            }
            let temp = i;
            while (temp < len && (text[temp] === " " || text[temp] === "	")) {
              temp++;
            }
            if (text[temp] === "\r" || text[temp] === "\n") {
              i = temp;
            } else if (text[temp] === "/" && text[temp + 1] === "/") {
              i = temp + 2;
              while (i < len && text[i] !== "\r" && text[i] !== "\n") i++;
            } else if (temp < len && text[temp] === "|") {
              i = temp + 1;
            } else if (temp < len && text[temp] === '"' && text[temp + 1] !== '"') {
              i = temp + 1;
              break;
            } else {
              break;
            }
          } else {
            i++;
          }
        }
        const end = i;
        spans.push({
          start,
          end,
          rawText: text.slice(start, end)
        });
        continue;
      }
      i++;
    }
    return spans;
  }
  function detectVariableName(prefix) {
    const trimmed = prefix.trimEnd();
    const textMatch = trimmed.match(
      /(?:^|[^\p{L}\p{N}_])([\p{L}_][\p{L}\p{N}_]*)\s*\.\s*(?:Текст|Text)\s*=\s*$/iu
    );
    if (textMatch) {
      return textMatch[1];
    }
    const newQueryMatches = Array.from(
      trimmed.matchAll(
        /(?:^|[^\p{L}\p{N}_])([\p{L}_][\p{L}\p{N}_]*)\s*=\s*(?:Новый\s+Запрос|New\s+Query)/giu
      )
    );
    if (newQueryMatches.length > 0) {
      return newQueryMatches[newQueryMatches.length - 1][1];
    }
    return void 0;
  }
  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function findStatementRange(documentText, literalStart, literalEnd) {
    const prefix = documentText.slice(0, literalStart);
    const suffix = documentText.slice(literalEnd);
    const constructorMatch = prefix.match(
      /(?:^|[\r\n;])[ \t]*(?:([\p{L}_][\p{L}\p{N}_]*)\s*=\s*)?(?:Новый\s+Запрос|New\s+Query)\s*\(\s*$/iu
    );
    if (constructorMatch) {
      const closingMatch = suffix.match(/^\s*\)[ \t]*(?:;[ \t]*)?(?:\/\/[^\r\n]*)?(?=\r?\n|$)/);
      if (!closingMatch) {
        return void 0;
      }
      const matchStr = constructorMatch[0];
      const leadingBoundaryMatch = matchStr.match(/^[\r\n;][ \t]*/);
      const leadingOffset = leadingBoundaryMatch ? leadingBoundaryMatch[0].length : 0;
      const startOffset = literalStart - matchStr.length + leadingOffset;
      const endOffset = literalEnd + closingMatch[0].length;
      return { startOffset, endOffset };
    }
    const assignMatch = prefix.match(
      /(?:^|[\r\n;])[ \t]*((?:([\p{L}_][\p{L}\p{N}_]*)\s*\.\s*(?:Текст|Text))|([\p{L}_][\p{L}\p{N}_]*))\s*=\s*$/iu
    );
    if (assignMatch) {
      const semiMatch = suffix.match(/^[ \t]*;[ \t]*(?:\/\/[^\r\n]*)?/);
      if (!semiMatch) {
        return void 0;
      }
      const matchStr = assignMatch[0];
      const leadingBoundaryMatch = matchStr.match(/^[\r\n;][ \t]*/);
      const leadingOffset = leadingBoundaryMatch ? leadingBoundaryMatch[0].length : 0;
      let startOffset = literalStart - matchStr.length + leadingOffset;
      const varName = (assignMatch[2] || assignMatch[3] || "").trim();
      if (varName) {
        const constructorLine = new RegExp(
          `^[ \\t]*(${escapeRegExp(varName)}\\s*=\\s*(?:\u041D\u043E\u0432\u044B\u0439\\s+\u0417\u0430\u043F\u0440\u043E\u0441|New\\s+Query)\\s*;)[ \\t]*(?:\\/\\/[^\\r\\n]*)?$`,
          "iu"
        );
        let lineEnd = startOffset;
        while (lineEnd > 0 && (documentText[lineEnd - 1] === " " || documentText[lineEnd - 1] === "	")) lineEnd--;
        while (lineEnd > 0 && (documentText[lineEnd - 1] === "\n" || documentText[lineEnd - 1] === "\r")) {
          if (documentText[lineEnd - 1] === "\n") lineEnd--;
          if (lineEnd > 0 && documentText[lineEnd - 1] === "\r") lineEnd--;
          const lineStart = documentText.lastIndexOf("\n", lineEnd - 1) + 1;
          const line = documentText.slice(lineStart, lineEnd);
          const constructor = constructorLine.exec(line);
          if (constructor) {
            startOffset = lineStart + line.indexOf(constructor[1]);
            break;
          }
          if (!/^[ \t]*(?:\/\/.*)?$/.test(line)) break;
          lineEnd = lineStart;
        }
      }
      const endOffset = literalEnd + semiMatch[0].length;
      return { startOffset, endOffset };
    }
    return void 0;
  }
  function extractBslQuery(documentText, cursorOffset, selectionRange) {
    const docLen = documentText.length;
    const clampedCursor = Math.max(0, Math.min(cursorOffset, docLen));
    const literals = findBslLiterals(documentText);
    if (selectionRange && selectionRange.start !== selectionRange.end) {
      const selStart = Math.max(0, Math.min(selectionRange.start, selectionRange.end));
      const selEnd = Math.min(docLen, Math.max(selectionRange.start, selectionRange.end));
      const enclosingLiteral = literals.find((lit) => lit.start <= selStart && selEnd <= lit.end);
      const matchingLiteral = literals.find(
        (lit) => lit.start >= selStart && lit.end <= selEnd && documentText.slice(selStart, lit.start).trim() === "" && documentText.slice(lit.end, selEnd).trim() === ""
      );
      const targetLit = enclosingLiteral || matchingLiteral;
      if (targetLit && hasQueryKeywords(cleanBslLiteral(targetLit.rawText))) {
        const sdblText = cleanBslLiteral(targetLit.rawText);
        const startPos = offsetToPosition(documentText, targetLit.start);
        const endPos = offsetToPosition(documentText, targetLit.end);
        const varName = detectVariableName(documentText.slice(0, targetLit.start));
        const stmtOffsets = findStatementRange(documentText, targetLit.start, targetLit.end);
        let statementRange;
        if (stmtOffsets) {
          const sPos = offsetToPosition(documentText, stmtOffsets.startOffset);
          const ePos = offsetToPosition(documentText, stmtOffsets.endOffset);
          statementRange = {
            startOffset: stmtOffsets.startOffset,
            endOffset: stmtOffsets.endOffset,
            startLine: sPos.line,
            startColumn: sPos.column,
            endLine: ePos.line,
            endColumn: ePos.column
          };
        }
        return {
          rawBslText: targetLit.rawText,
          sdblText,
          replaceRange: {
            startOffset: targetLit.start,
            endOffset: targetLit.end,
            startLine: startPos.line,
            startColumn: startPos.column,
            endLine: endPos.line,
            endColumn: endPos.column
          },
          ...statementRange ? { statementRange } : {},
          isNewQuery: false,
          ...varName ? { variableName: varName } : {}
        };
      }
      const rawSelected = documentText.slice(selStart, selEnd);
      const trimmed = rawSelected.trim();
      if (trimmed.length > 0) {
        const isLiteral = trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2;
        const isSdblDirect = /^(?:ВЫБРАТЬ|SELECT|УНИЧТОЖИТЬ|DROP)\b/iu.test(trimmed);
        if (isLiteral || isSdblDirect || hasQueryKeywords(trimmed)) {
          const sdblText = isLiteral || trimmed.includes("|") ? cleanBslLiteral(rawSelected) : trimmed;
          if (hasQueryKeywords(sdblText)) {
            const startPos = offsetToPosition(documentText, selStart);
            const endPos = offsetToPosition(documentText, selEnd);
            const varName = detectVariableName(documentText.slice(0, selStart));
            const stmtOffsets = findStatementRange(documentText, selStart, selEnd);
            let statementRange;
            if (stmtOffsets) {
              const sPos = offsetToPosition(documentText, stmtOffsets.startOffset);
              const ePos = offsetToPosition(documentText, stmtOffsets.endOffset);
              statementRange = {
                startOffset: stmtOffsets.startOffset,
                endOffset: stmtOffsets.endOffset,
                startLine: sPos.line,
                startColumn: sPos.column,
                endLine: ePos.line,
                endColumn: ePos.column
              };
            }
            return {
              rawBslText: rawSelected,
              sdblText,
              replaceRange: {
                startOffset: selStart,
                endOffset: selEnd,
                startLine: startPos.line,
                startColumn: startPos.column,
                endLine: endPos.line,
                endColumn: endPos.column
              },
              ...statementRange ? { statementRange } : {},
              isNewQuery: false,
              ...varName ? { variableName: varName } : {}
            };
          }
        }
      }
    }
    const matchedLiteral = literals.find(
      (lit) => clampedCursor >= lit.start && clampedCursor <= lit.end
    );
    if (matchedLiteral && hasQueryKeywords(matchedLiteral.rawText)) {
      const sdblText = cleanBslLiteral(matchedLiteral.rawText);
      const startPos = offsetToPosition(documentText, matchedLiteral.start);
      const endPos = offsetToPosition(documentText, matchedLiteral.end);
      const varName = detectVariableName(documentText.slice(0, matchedLiteral.start));
      const stmtOffsets = findStatementRange(documentText, matchedLiteral.start, matchedLiteral.end);
      let statementRange;
      if (stmtOffsets) {
        const sPos = offsetToPosition(documentText, stmtOffsets.startOffset);
        const ePos = offsetToPosition(documentText, stmtOffsets.endOffset);
        statementRange = {
          startOffset: stmtOffsets.startOffset,
          endOffset: stmtOffsets.endOffset,
          startLine: sPos.line,
          startColumn: sPos.column,
          endLine: ePos.line,
          endColumn: ePos.column
        };
      }
      return {
        rawBslText: matchedLiteral.rawText,
        sdblText,
        replaceRange: {
          startOffset: matchedLiteral.start,
          endOffset: matchedLiteral.end,
          startLine: startPos.line,
          startColumn: startPos.column,
          endLine: endPos.line,
          endColumn: endPos.column
        },
        ...statementRange ? { statementRange } : {},
        isNewQuery: false,
        ...varName ? { variableName: varName } : {}
      };
    }
    const cursorPos = offsetToPosition(documentText, clampedCursor);
    return {
      rawBslText: "",
      sdblText: "",
      replaceRange: {
        startOffset: clampedCursor,
        endOffset: clampedCursor,
        startLine: cursorPos.line,
        startColumn: cursorPos.column,
        endLine: cursorPos.line,
        endColumn: cursorPos.column
      },
      isNewQuery: true
    };
  }

  // vendor/cdt41-query-builder/editor/queryCodeTemplates.ts
  function generateBslSimpleQuery(pkg, options) {
    return formatToBslLiteral(pkg, options);
  }
  function generateBslQueryWithProcessing(pkg, options) {
    const varName = options?.variableName?.trim() || "\u0417\u0430\u043F\u0440\u043E\u0441";
    const indent = options?.indent ?? "	";
    const parts = [];
    const literal = formatToBslLiteral(pkg, { indent });
    const indentedLiteral = literal.split("\n").map((line) => `${indent}${line}`).join("\n");
    parts.push(`${varName} = \u041D\u043E\u0432\u044B\u0439 \u0417\u0430\u043F\u0440\u043E\u0441;
${varName}.\u0422\u0435\u043A\u0441\u0442 =
${indentedLiteral};`);
    const params = extractParameters(pkg);
    if (params.length > 0) {
      const paramLines = params.map(
        (param) => `${varName}.\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440("${param}", ${param});`
      );
      parts.push(paramLines.join("\n"));
    }
    parts.push(`\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0417\u0430\u043F\u0440\u043E\u0441\u0430 = ${varName}.\u0412\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C();`);
    const queryHasTotals = pkg.queries.some(
      (q) => q.type === "Select" && Boolean(
        q.totals && (q.totals.overall || q.totals.fields && q.totals.fields.length > 0 || q.totals.by && q.totals.by.length > 0)
      )
    );
    if (queryHasTotals) {
      const totalsLines = [
        "\u0412\u044B\u0431\u043E\u0440\u043A\u0430\u0418\u0442\u043E\u0433\u0438 = \u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0417\u0430\u043F\u0440\u043E\u0441\u0430.\u0412\u044B\u0431\u0440\u0430\u0442\u044C(\u041E\u0431\u0445\u043E\u0434\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0430\u0417\u0430\u043F\u0440\u043E\u0441\u0430.\u041F\u043E\u0413\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u043A\u0430\u043C);",
        "\u041F\u043E\u043A\u0430 \u0412\u044B\u0431\u043E\u0440\u043A\u0430\u0418\u0442\u043E\u0433\u0438.\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439() \u0426\u0438\u043A\u043B",
        `${indent}// \u041E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u0438\u0442\u043E\u0433\u043E\u0432`,
        "",
        `${indent}\u0412\u044B\u0431\u043E\u0440\u043A\u0430\u0414\u0435\u0442\u0430\u043B\u0438 = \u0412\u044B\u0431\u043E\u0440\u043A\u0430\u0418\u0442\u043E\u0433\u0438.\u0412\u044B\u0431\u0440\u0430\u0442\u044C();`,
        `${indent}\u041F\u043E\u043A\u0430 \u0412\u044B\u0431\u043E\u0440\u043A\u0430\u0414\u0435\u0442\u0430\u043B\u0438.\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439() \u0426\u0438\u043A\u043B`,
        `${indent}${indent}// \u041E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u0434\u0435\u0442\u0430\u043B\u044C\u043D\u044B\u0445 \u0437\u0430\u043F\u0438\u0441\u0435\u0439`,
        `${indent}\u041A\u043E\u043D\u0435\u0446\u0426\u0438\u043A\u043B\u0430;`,
        "\u041A\u043E\u043D\u0435\u0446\u0426\u0438\u043A\u043B\u0430;"
      ];
      parts.push(totalsLines.join("\n"));
    } else {
      const detailLines = [
        "\u0412\u044B\u0431\u043E\u0440\u043A\u0430\u0414\u0435\u0442\u0430\u043B\u044C\u043D\u044B\u0435\u0417\u0430\u043F\u0438\u0441\u0438 = \u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0417\u0430\u043F\u0440\u043E\u0441\u0430.\u0412\u044B\u0431\u0440\u0430\u0442\u044C();",
        "\u041F\u043E\u043A\u0430 \u0412\u044B\u0431\u043E\u0440\u043A\u0430\u0414\u0435\u0442\u0430\u043B\u044C\u043D\u044B\u0435\u0417\u0430\u043F\u0438\u0441\u0438.\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439() \u0426\u0438\u043A\u043B",
        `${indent}// \u041E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u0441\u0442\u0440\u043E\u043A\u0438 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0430`,
        "\u041A\u043E\u043D\u0435\u0446\u0426\u0438\u043A\u043B\u0430;"
      ];
      parts.push(detailLines.join("\n"));
    }
    return parts.join("\n\n");
  }

  // vendor/cdt41-query-builder/metadata/standardAttributesCatalog.ts
  var ATTRIBUTE_DATA_TYPES = {
    \u0421\u0441\u044B\u043B\u043A\u0430: "Ref",
    \u041F\u043E\u0440\u044F\u0434\u043E\u043A: "Number",
    \u041F\u043E\u043C\u0435\u0442\u043A\u0430\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u044F: "Boolean",
    \u041F\u0440\u0435\u0434\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0439: "Boolean",
    \u041A\u043E\u0434: "String",
    \u041D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435: "String",
    \u0420\u043E\u0434\u0438\u0442\u0435\u043B\u044C: "Ref",
    \u0412\u043B\u0430\u0434\u0435\u043B\u0435\u0446: "Ref",
    \u042D\u0442\u043E\u0413\u0440\u0443\u043F\u043F\u0430: "Boolean",
    \u0414\u0430\u0442\u0430: "Date",
    \u041D\u043E\u043C\u0435\u0440: "String",
    \u041F\u0440\u043E\u0432\u0435\u0434\u0435\u043D: "Boolean",
    \u0412\u0438\u0434: "Ref",
    \u041F\u0435\u0440\u0438\u043E\u0434: "Date",
    \u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440: "Ref",
    \u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438: "Number",
    \u0410\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C: "Boolean",
    \u0412\u0438\u0434\u0414\u0432\u0438\u0436\u0435\u043D\u0438\u044F: "AccumulationRecordType",
    \u0421\u0447\u0435\u0442\u0414\u0442: "Ref",
    \u0421\u0447\u0435\u0442\u041A\u0442: "Ref"
  };
  function normalizeMetadataType(type) {
    const clean = type.trim().toLowerCase();
    switch (clean) {
      case "catalog":
      case "catalogs":
      case "\u0441\u043F\u0440\u0430\u0432\u043E\u0447\u043D\u0438\u043A":
      case "\u0441\u043F\u0440\u0430\u0432\u043E\u0447\u043D\u0438\u043A\u0438":
        return "Catalog";
      case "document":
      case "documents":
      case "\u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442":
      case "\u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B":
        return "Document";
      case "chartofcharacteristictypes":
      case "chartsofcharacteristictypes":
      case "\u043F\u043B\u0430\u043D\u0432\u0438\u0434\u043E\u0432\u0445\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A":
      case "\u043F\u043B\u0430\u043D\u044B\u0432\u0438\u0434\u043E\u0432\u0445\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A":
        return "ChartOfCharacteristicTypes";
      case "chartofaccounts":
      case "chartsofaccounts":
      case "\u043F\u043B\u0430\u043D\u0441\u0447\u0435\u0442\u043E\u0432":
      case "\u043F\u043B\u0430\u043D\u044B\u0441\u0447\u0435\u0442\u043E\u0432":
        return "ChartOfAccounts";
      case "informationregister":
      case "informationregisters":
      case "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0441\u0432\u0435\u0434\u0435\u043D\u0438\u0439":
      case "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u044B\u0441\u0432\u0435\u0434\u0435\u043D\u0438\u0439":
        return "InformationRegister";
      case "accumulationregister":
      case "accumulationregisters":
      case "\u0440\u0435\u0433\u0438\u0440\u043D\u0430\u043A\u043E\u043F\u043B\u0435\u043D\u0438\u044F":
      case "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u043D\u0430\u043A\u043E\u043F\u043B\u0435\u043D\u0438\u044F":
      case "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u044B\u043D\u0430\u043A\u043E\u043F\u043B\u0435\u043D\u0438\u044F":
        return "AccumulationRegister";
      case "accountingregister":
      case "accountingregisters":
      case "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0431\u0443\u0445\u0433\u0430\u043B\u0442\u0435\u0440\u0438\u0438":
      case "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u044B\u0431\u0443\u0445\u0433\u0430\u043B\u0442\u0435\u0440\u0438\u0438":
        return "AccountingRegister";
      case "enum":
      case "enums":
      case "\u043F\u0435\u0440\u0435\u0447\u0438\u0441\u043B\u0435\u043D\u0438\u0435":
      case "\u043F\u0435\u0440\u0435\u0447\u0438\u0441\u043B\u0435\u043D\u0438\u044F":
        return "Enum";
      case "tabularsection":
      case "tabularsections":
      case "\u0442\u0430\u0431\u043B\u0438\u0447\u043D\u0430\u044F\u0447\u0430\u0441\u0442\u044C":
      case "\u0442\u0430\u0431\u043B\u0438\u0447\u043D\u044B\u0435\u0447\u0430\u0441\u0442\u0438":
        return "TabularSection";
      default:
        return type;
    }
  }
  function getStandardAttributes(metadataType, options) {
    const normalized = normalizeMetadataType(metadataType);
    const isHierarchical = options?.isHierarchical ?? true;
    const hasOwner = options?.hasOwner ?? true;
    const isPeriodic = options?.isPeriodic ?? true;
    let attributeNames = [];
    switch (normalized) {
      case "Catalog":
        attributeNames = [
          "\u0421\u0441\u044B\u043B\u043A\u0430",
          "\u041F\u043E\u043C\u0435\u0442\u043A\u0430\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u044F",
          "\u041F\u0440\u0435\u0434\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0439",
          "\u041A\u043E\u0434",
          "\u041D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435",
          ...isHierarchical ? ["\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u044C"] : [],
          ...hasOwner ? ["\u0412\u043B\u0430\u0434\u0435\u043B\u0435\u0446"] : [],
          ...isHierarchical ? ["\u042D\u0442\u043E\u0413\u0440\u0443\u043F\u043F\u0430"] : []
        ];
        break;
      case "Document":
        attributeNames = ["\u0421\u0441\u044B\u043B\u043A\u0430", "\u041F\u043E\u043C\u0435\u0442\u043A\u0430\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u044F", "\u0414\u0430\u0442\u0430", "\u041D\u043E\u043C\u0435\u0440", "\u041F\u0440\u043E\u0432\u0435\u0434\u0435\u043D"];
        break;
      case "ChartOfCharacteristicTypes":
        attributeNames = [
          "\u0421\u0441\u044B\u043B\u043A\u0430",
          "\u041F\u043E\u043C\u0435\u0442\u043A\u0430\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u044F",
          "\u041F\u0440\u0435\u0434\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0439",
          "\u041A\u043E\u0434",
          "\u041D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435",
          ...isHierarchical ? ["\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u044C"] : [],
          ...isHierarchical ? ["\u042D\u0442\u043E\u0413\u0440\u0443\u043F\u043F\u0430"] : []
        ];
        break;
      case "ChartOfAccounts":
        attributeNames = [
          "\u0421\u0441\u044B\u043B\u043A\u0430",
          "\u041F\u043E\u043C\u0435\u0442\u043A\u0430\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u044F",
          "\u041A\u043E\u0434",
          "\u041D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435",
          ...isHierarchical ? ["\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u044C"] : [],
          "\u0412\u0438\u0434"
        ];
        break;
      case "InformationRegister":
        if (isPeriodic) {
          attributeNames = ["\u041F\u0435\u0440\u0438\u043E\u0434", "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "\u0410\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C"];
        } else {
          attributeNames = [];
        }
        break;
      case "AccumulationRegister":
        attributeNames = ["\u041F\u0435\u0440\u0438\u043E\u0434", "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "\u0410\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C", "\u0412\u0438\u0434\u0414\u0432\u0438\u0436\u0435\u043D\u0438\u044F"];
        break;
      case "AccountingRegister":
        attributeNames = ["\u041F\u0435\u0440\u0438\u043E\u0434", "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "\u0410\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C", "\u0421\u0447\u0435\u0442\u0414\u0442", "\u0421\u0447\u0435\u0442\u041A\u0442"];
        break;
      case "Enum":
        attributeNames = ["\u0421\u0441\u044B\u043B\u043A\u0430", "\u041F\u043E\u0440\u044F\u0434\u043E\u043A"];
        break;
      case "TabularSection":
        attributeNames = ["\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "\u0421\u0441\u044B\u043B\u043A\u0430"];
        break;
      default:
        attributeNames = [];
        break;
    }
    return attributeNames.map((name) => {
      const id = options?.parentId ? `${options.parentId}.${name}` : `${normalized}.${name}`;
      const fullName = options?.parentFullName ? `${options.parentFullName}.${name}` : name;
      const parentTableFullName = options?.parentTableFullName ?? options?.parentFullName;
      const parentTableName = options?.parentTableName ?? (parentTableFullName ? parentTableFullName.split(".").pop() : void 0);
      return {
        id,
        name,
        fullName,
        label: name,
        nodeType: "field",
        dataType: ATTRIBUTE_DATA_TYPES[name] ?? "String",
        isVirtual: false,
        parentTableFullName,
        parentTableName,
        fieldName: name
      };
    });
  }

  // vendor/cdt41-query-builder/metadata/virtualTablesCatalog.ts
  function resolveRegisterType(registerType) {
    const clean = registerType.trim().toLowerCase();
    if (clean === "informationregister" || clean === "informationregisters" || clean === "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0441\u0432\u0435\u0434\u0435\u043D\u0438\u0439" || clean === "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u044B\u0441\u0432\u0435\u0434\u0435\u043D\u0438\u0439") {
      return {
        canonicalType: "InformationRegister",
        russianPrefix: "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0421\u0432\u0435\u0434\u0435\u043D\u0438\u0439"
      };
    }
    if (clean === "accumulationregister" || clean === "accumulationregisters" || clean === "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u043D\u0430\u043A\u043E\u043F\u043B\u0435\u043D\u0438\u044F" || clean === "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u044B\u043D\u0430\u043A\u043E\u043F\u043B\u0435\u043D\u0438\u044F") {
      return {
        canonicalType: "AccumulationRegister",
        russianPrefix: "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u041D\u0430\u043A\u043E\u043F\u043B\u0435\u043D\u0438\u044F"
      };
    }
    if (clean === "accountingregister" || clean === "accountingregisters" || clean === "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0431\u0443\u0445\u0433\u0430\u043B\u0442\u0435\u0440\u0438\u0438" || clean === "\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u044B\u0431\u0443\u0445\u0433\u0430\u043B\u0442\u0435\u0440\u0438\u0438") {
      return {
        canonicalType: "AccountingRegister",
        russianPrefix: "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0411\u0443\u0445\u0433\u0430\u043B\u0442\u0435\u0440\u0438\u0438"
      };
    }
    return null;
  }
  function makeFieldNode(parentVtId, parentVtFullName, name, dataType = "String", label = name, parentTableName, fieldName) {
    return {
      id: `${parentVtId}.${name}`,
      name,
      fullName: `${parentVtFullName}.${name}`,
      label,
      nodeType: "field",
      dataType,
      isVirtual: true,
      parentTableFullName: parentVtFullName,
      parentTableName: parentTableName ?? (parentVtFullName ? parentVtFullName.split(".").slice(1).join(".") : void 0),
      fieldName: fieldName ?? name
    };
  }
  function cloneFieldsWithParent(fields, parentVtId, parentVtFullName, suffix = "", parentTableName) {
    return fields.map((f) => {
      const fieldName = `${f.name}${suffix}`;
      return {
        id: `${parentVtId}.${fieldName}`,
        name: fieldName,
        fullName: `${parentVtFullName}.${fieldName}`,
        label: `${f.label || f.name}${suffix}`,
        nodeType: "field",
        dataType: f.dataType ?? "String",
        isVirtual: true,
        parentTableFullName: parentVtFullName,
        parentTableName: parentTableName ?? (parentVtFullName ? parentVtFullName.split(".").slice(1).join(".") : void 0),
        fieldName
      };
    });
  }
  function getVirtualTables(registerType, registerName, dimensions = [], resources = [], attributes = [], options) {
    const regInfo = resolveRegisterType(registerType);
    if (!regInfo) {
      return [];
    }
    const { canonicalType, russianPrefix } = regInfo;
    const result = [];
    function createVt(vtShortName, params, buildFields) {
      const id = `${canonicalType}.${registerName}.${vtShortName}`;
      const fullName = `${russianPrefix}.${registerName}.${vtShortName}`;
      const name = `${registerName}.${vtShortName}`;
      const label = vtShortName;
      const fields = buildFields(id, fullName);
      return {
        id,
        name,
        fullName,
        label,
        nodeType: "virtualTable",
        isVirtual: true,
        params,
        children: fields,
        hasChildren: fields.length > 0
      };
    }
    if (canonicalType === "InformationRegister") {
      if (options?.isPeriodic === false) {
        return [];
      }
      const sliceParams = [
        { name: "\u041F\u0435\u0440\u0438\u043E\u0434", description: "\u041C\u043E\u043C\u0435\u043D\u0442 \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u043D\u0430 \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442\u0441\u044F \u0441\u0440\u0435\u0437" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430 \u0437\u0430\u043F\u0438\u0441\u0435\u0439" }
      ];
      const makeSliceFields = (vtId, vtFullName) => [
        ...cloneFieldsWithParent(dimensions, vtId, vtFullName),
        ...cloneFieldsWithParent(resources, vtId, vtFullName),
        ...cloneFieldsWithParent(attributes, vtId, vtFullName),
        makeFieldNode(vtId, vtFullName, "\u041F\u0435\u0440\u0438\u043E\u0434", "Date")
      ];
      result.push(
        createVt("\u0421\u0440\u0435\u0437\u041F\u0435\u0440\u0432\u044B\u0445", sliceParams, makeSliceFields),
        createVt("\u0421\u0440\u0435\u0437\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0445", sliceParams, makeSliceFields)
      );
    } else if (canonicalType === "AccumulationRegister") {
      const regKind = options?.registerTypeKind?.trim().toLowerCase();
      const isTurnoversOnly = regKind === "turnovers" || regKind === "\u043E\u0431\u043E\u0440\u043E\u0442\u044B";
      if (!isTurnoversOnly) {
        const balancesParams = [
          { name: "\u041F\u0435\u0440\u0438\u043E\u0434", description: "\u041C\u043E\u043C\u0435\u043D\u0442 \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u043D\u0430 \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0440\u0430\u0441\u0441\u0447\u0438\u0442\u044B\u0432\u0430\u044E\u0442\u0441\u044F \u043E\u0441\u0442\u0430\u0442\u043A\u0438" },
          { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430 \u0437\u0430\u043F\u0438\u0441\u0435\u0439" }
        ];
        result.push(
          createVt("\u041E\u0441\u0442\u0430\u0442\u043A\u0438", balancesParams, (vtId, vtFullName) => [
            ...cloneFieldsWithParent(dimensions, vtId, vtFullName),
            ...cloneFieldsWithParent(resources, vtId, vtFullName, "\u041E\u0441\u0442\u0430\u0442\u043E\u043A")
          ])
        );
      }
      const turnoversParams = [
        { name: "\u041D\u0430\u0447\u0430\u043B\u043E\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041D\u0430\u0447\u0430\u043B\u043E \u043F\u0435\u0440\u0438\u043E\u0434\u0430 \u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F \u043E\u0431\u043E\u0440\u043E\u0442\u043E\u0432" },
        { name: "\u041A\u043E\u043D\u0435\u0446\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041A\u043E\u043D\u0435\u0446 \u043F\u0435\u0440\u0438\u043E\u0434\u0430 \u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F \u043E\u0431\u043E\u0440\u043E\u0442\u043E\u0432" },
        { name: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C", description: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u043A\u0438 (\u0417\u0430\u043F\u0438\u0441\u044C, \u0414\u0435\u043D\u044C, \u041C\u0435\u0441\u044F\u0446 \u0438 \u0442.\u0434.)" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430 \u0437\u0430\u043F\u0438\u0441\u0435\u0439" }
      ];
      result.push(
        createVt("\u041E\u0431\u043E\u0440\u043E\u0442\u044B", turnoversParams, (vtId, vtFullName) => [
          ...cloneFieldsWithParent(dimensions, vtId, vtFullName),
          ...cloneFieldsWithParent(resources, vtId, vtFullName, "\u041E\u0431\u043E\u0440\u043E\u0442"),
          makeFieldNode(vtId, vtFullName, "\u041F\u0435\u0440\u0438\u043E\u0434", "Date"),
          makeFieldNode(vtId, vtFullName, "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "Number")
        ])
      );
      if (!isTurnoversOnly) {
        const boParams = [
          { name: "\u041D\u0430\u0447\u0430\u043B\u043E\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041D\u0430\u0447\u0430\u043B\u043E \u043F\u0435\u0440\u0438\u043E\u0434\u0430 \u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F" },
          { name: "\u041A\u043E\u043D\u0435\u0446\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041A\u043E\u043D\u0435\u0446 \u043F\u0435\u0440\u0438\u043E\u0434\u0430 \u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F" },
          { name: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C", description: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u043A\u0438" },
          { name: "\u041C\u0435\u0442\u043E\u0434\u0414\u043E\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F", description: "\u041C\u0435\u0442\u043E\u0434 \u0434\u043E\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F \u043F\u0435\u0440\u0438\u043E\u0434\u043E\u0432" },
          { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430 \u0437\u0430\u043F\u0438\u0441\u0435\u0439" }
        ];
        result.push(
          createVt("\u041E\u0441\u0442\u0430\u0442\u043A\u0438\u0418\u041E\u0431\u043E\u0440\u043E\u0442\u044B", boParams, (vtId, vtFullName) => {
            const resourceFields = [];
            for (const res of resources) {
              resourceFields.push(
                makeFieldNode(vtId, vtFullName, `${res.name}\u041D\u0430\u0447\u0430\u043B\u044C\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A`, res.dataType ?? "Number"),
                makeFieldNode(vtId, vtFullName, `${res.name}\u041A\u043E\u043D\u0435\u0447\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A`, res.dataType ?? "Number"),
                makeFieldNode(vtId, vtFullName, `${res.name}\u041F\u0440\u0438\u0445\u043E\u0434`, res.dataType ?? "Number"),
                makeFieldNode(vtId, vtFullName, `${res.name}\u0420\u0430\u0441\u0445\u043E\u0434`, res.dataType ?? "Number"),
                makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0431\u043E\u0440\u043E\u0442`, res.dataType ?? "Number")
              );
            }
            return [
              ...cloneFieldsWithParent(dimensions, vtId, vtFullName),
              ...resourceFields,
              makeFieldNode(vtId, vtFullName, "\u041F\u0435\u0440\u0438\u043E\u0434", "Date"),
              makeFieldNode(vtId, vtFullName, "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "Ref"),
              makeFieldNode(vtId, vtFullName, "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "Number")
            ];
          })
        );
      }
    } else if (canonicalType === "AccountingRegister") {
      const acctBalancesParams = [
        { name: "\u041F\u0435\u0440\u0438\u043E\u0434", description: "\u041C\u043E\u043C\u0435\u043D\u0442 \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u0440\u0430\u0441\u0447\u0435\u0442\u0430 \u043E\u0441\u0442\u0430\u0442\u043A\u043E\u0432" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435\u0421\u0447\u0435\u0442\u0430", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430 \u0441\u0447\u0435\u0442\u043E\u0432" },
        { name: "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E", description: "\u0421\u043F\u0438\u0441\u043E\u043A \u0441\u0443\u0431\u043A\u043E\u043D\u0442\u043E" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430 \u0437\u0430\u043F\u0438\u0441\u0435\u0439" }
      ];
      result.push(
        createVt("\u041E\u0441\u0442\u0430\u0442\u043A\u0438", acctBalancesParams, (vtId, vtFullName) => {
          const resFields = [];
          for (const res of resources) {
            resFields.push(
              makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0441\u0442\u0430\u0442\u043E\u043A`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0441\u0442\u0430\u0442\u043E\u043A\u0414\u0442`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0441\u0442\u0430\u0442\u043E\u043A\u041A\u0442`, res.dataType ?? "Number")
            );
          }
          return [
            makeFieldNode(vtId, vtFullName, "\u0421\u0447\u0435\u0442", "Ref"),
            ...cloneFieldsWithParent(dimensions, vtId, vtFullName),
            makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E1", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E2", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E3", "Ref"),
            ...resFields
          ];
        })
      );
      const acctTurnoversParams = [
        { name: "\u041D\u0430\u0447\u0430\u043B\u043E\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041D\u0430\u0447\u0430\u043B\u043E \u043F\u0435\u0440\u0438\u043E\u0434\u0430" },
        { name: "\u041A\u043E\u043D\u0435\u0446\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041A\u043E\u043D\u0435\u0446 \u043F\u0435\u0440\u0438\u043E\u0434\u0430" },
        { name: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C", description: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u043A\u0438" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435\u0421\u0447\u0435\u0442\u0430", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u0441\u0447\u0435\u0442\u0430" },
        { name: "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E", description: "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435\u041A\u043E\u0440\u0421\u0447\u0435\u0442\u0430", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043A\u043E\u0440\u0440\u0435\u0441\u043F\u043E\u043D\u0434\u0438\u0440\u0443\u044E\u0449\u0435\u0433\u043E \u0441\u0447\u0435\u0442\u0430" },
        { name: "\u041A\u043E\u0440\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E", description: "\u041A\u043E\u0440\u0440\u0435\u0441\u043F\u043E\u043D\u0434\u0438\u0440\u0443\u044E\u0449\u0435\u0435 \u0441\u0443\u0431\u043A\u043E\u043D\u0442\u043E" }
      ];
      result.push(
        createVt("\u041E\u0431\u043E\u0440\u043E\u0442\u044B", acctTurnoversParams, (vtId, vtFullName) => {
          const resFields = [];
          for (const res of resources) {
            resFields.push(
              makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0431\u043E\u0440\u043E\u0442`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0431\u043E\u0440\u043E\u0442\u0414\u0442`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0431\u043E\u0440\u043E\u0442\u041A\u0442`, res.dataType ?? "Number")
            );
          }
          return [
            makeFieldNode(vtId, vtFullName, "\u0421\u0447\u0435\u0442", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u041A\u043E\u0440\u0421\u0447\u0435\u0442", "Ref"),
            ...cloneFieldsWithParent(dimensions, vtId, vtFullName),
            makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E1", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E2", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E3", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u041A\u043E\u0440\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E1", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u041A\u043E\u0440\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E2", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u041A\u043E\u0440\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E3", "Ref"),
            ...resFields,
            makeFieldNode(vtId, vtFullName, "\u041F\u0435\u0440\u0438\u043E\u0434", "Date"),
            makeFieldNode(vtId, vtFullName, "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "Number")
          ];
        })
      );
      const acctBoParams = [
        { name: "\u041D\u0430\u0447\u0430\u043B\u043E\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041D\u0430\u0447\u0430\u043B\u043E \u043F\u0435\u0440\u0438\u043E\u0434\u0430" },
        { name: "\u041A\u043E\u043D\u0435\u0446\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041A\u043E\u043D\u0435\u0446 \u043F\u0435\u0440\u0438\u043E\u0434\u0430" },
        { name: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C", description: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u043A\u0438" },
        { name: "\u041C\u0435\u0442\u043E\u0434\u0414\u043E\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F", description: "\u041C\u0435\u0442\u043E\u0434 \u0434\u043E\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F \u043F\u0435\u0440\u0438\u043E\u0434\u043E\u0432" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435\u0421\u0447\u0435\u0442\u0430", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u0441\u0447\u0435\u0442\u0430" },
        { name: "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E", description: "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430" }
      ];
      result.push(
        createVt("\u041E\u0441\u0442\u0430\u0442\u043A\u0438\u0418\u041E\u0431\u043E\u0440\u043E\u0442\u044B", acctBoParams, (vtId, vtFullName) => {
          const resFields = [];
          for (const res of resources) {
            resFields.push(
              makeFieldNode(vtId, vtFullName, `${res.name}\u041D\u0430\u0447\u0430\u043B\u044C\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041D\u0430\u0447\u0430\u043B\u044C\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A\u0414\u0442`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041D\u0430\u0447\u0430\u043B\u044C\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A\u041A\u0442`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041A\u043E\u043D\u0435\u0447\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041A\u043E\u043D\u0435\u0447\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A\u0414\u0442`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041A\u043E\u043D\u0435\u0447\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A\u041A\u0442`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0431\u043E\u0440\u043E\u0442`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0431\u043E\u0440\u043E\u0442\u0414\u0442`, res.dataType ?? "Number"),
              makeFieldNode(vtId, vtFullName, `${res.name}\u041E\u0431\u043E\u0440\u043E\u0442\u041A\u0442`, res.dataType ?? "Number")
            );
          }
          return [
            makeFieldNode(vtId, vtFullName, "\u0421\u0447\u0435\u0442", "Ref"),
            ...cloneFieldsWithParent(dimensions, vtId, vtFullName),
            makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E1", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E2", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E3", "Ref"),
            ...resFields,
            makeFieldNode(vtId, vtFullName, "\u041F\u0435\u0440\u0438\u043E\u0434", "Date"),
            makeFieldNode(vtId, vtFullName, "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "Ref"),
            makeFieldNode(vtId, vtFullName, "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "Number")
          ];
        })
      );
      const acctSubcontoParams = [
        { name: "\u041D\u0430\u0447\u0430\u043B\u043E\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041D\u0430\u0447\u0430\u043B\u043E \u043F\u0435\u0440\u0438\u043E\u0434\u0430" },
        { name: "\u041A\u043E\u043D\u0435\u0446\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041A\u043E\u043D\u0435\u0446 \u043F\u0435\u0440\u0438\u043E\u0434\u0430" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430" },
        { name: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C", description: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u043A\u0438" }
      ];
      result.push(
        createVt("\u0414\u0432\u0438\u0436\u0435\u043D\u0438\u044F\u0421\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E", acctSubcontoParams, (vtId, vtFullName) => [
          makeFieldNode(vtId, vtFullName, "\u0421\u0447\u0435\u0442", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u041A\u043E\u0440\u0421\u0447\u0435\u0442", "Ref"),
          ...cloneFieldsWithParent(dimensions, vtId, vtFullName),
          makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E1", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E2", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E3", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u041A\u043E\u0440\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E1", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u041A\u043E\u0440\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E2", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u041A\u043E\u0440\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E3", "Ref"),
          ...cloneFieldsWithParent(attributes, vtId, vtFullName),
          ...cloneFieldsWithParent(resources, vtId, vtFullName),
          makeFieldNode(vtId, vtFullName, "\u041F\u0435\u0440\u0438\u043E\u0434", "Date"),
          makeFieldNode(vtId, vtFullName, "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "Number"),
          makeFieldNode(vtId, vtFullName, "\u0410\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C", "Boolean"),
          makeFieldNode(vtId, vtFullName, "\u0412\u0438\u0434\u0414\u0432\u0438\u0436\u0435\u043D\u0438\u044F", "String")
        ])
      );
      const dtKtParams = [
        { name: "\u041D\u0430\u0447\u0430\u043B\u043E\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041D\u0430\u0447\u0430\u043B\u043E \u043F\u0435\u0440\u0438\u043E\u0434\u0430" },
        { name: "\u041A\u043E\u043D\u0435\u0446\u041F\u0435\u0440\u0438\u043E\u0434\u0430", description: "\u041A\u043E\u043D\u0435\u0446 \u043F\u0435\u0440\u0438\u043E\u0434\u0430" },
        { name: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C", description: "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u043D\u043E\u0441\u0442\u044C" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435\u0421\u0447\u0435\u0442\u0430\u0414\u0442", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u0441\u0447\u0435\u0442\u0430 \u0414\u0442" },
        { name: "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E\u0414\u0442", description: "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E \u0414\u0442" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435\u0421\u0447\u0435\u0442\u0430\u041A\u0442", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u0441\u0447\u0435\u0442\u0430 \u041A\u0442" },
        { name: "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E\u041A\u0442", description: "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E \u041A\u0442" },
        { name: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435", description: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u043E\u0442\u0431\u043E\u0440\u0430" }
      ];
      result.push(
        createVt("\u041E\u0431\u043E\u0440\u043E\u0442\u044B\u0414\u0442\u041A\u0442", dtKtParams, (vtId, vtFullName) => [
          makeFieldNode(vtId, vtFullName, "\u0421\u0447\u0435\u0442\u0414\u0442", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u0421\u0447\u0435\u0442\u041A\u0442", "Ref"),
          ...cloneFieldsWithParent(dimensions, vtId, vtFullName),
          makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E\u0414\u04421", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E\u0414\u04422", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E\u0414\u04423", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E\u041A\u04421", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E\u041A\u04422", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E\u041A\u04423", "Ref"),
          ...cloneFieldsWithParent(resources, vtId, vtFullName, "\u041E\u0431\u043E\u0440\u043E\u0442"),
          makeFieldNode(vtId, vtFullName, "\u041F\u0435\u0440\u0438\u043E\u0434", "Date"),
          makeFieldNode(vtId, vtFullName, "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "Ref"),
          makeFieldNode(vtId, vtFullName, "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "Number")
        ])
      );
    }
    return result;
  }

  // vendor/cdt41-query-builder/sdbl/sdblUnionAlign.ts
  function nullField() {
    return { expression: { type: "Literal", valueType: "null", value: null, raw: "NULL" } };
  }
  function expressionText(field) {
    const expression = field.expression;
    return (typeof expression === "string" ? expression : formatExpression(expression)).replace(/\s+/g, " ").trim();
  }
  function defaultName(field, branch) {
    if (field.alias) return field.alias;
    const text = expressionText(field);
    if (!/^[\p{L}_][\p{L}\p{N}_]*(?:\.[\p{L}_][\p{L}\p{N}_]*)*$/u.test(text)) return "";
    const parts = text.split(".");
    const owner = parts[0].toLowerCase();
    if (parts.length > 1 && getAllTablesFromClauses(branch.from).some((t) => String(t.alias || (t.source && "name" in t.source ? String(t.source.name).split(".").pop() : "")).toLowerCase() === owner))
      parts.shift();
    return parts.join("");
  }
  function matchedPairs(a, b) {
    const table = [];
    for (let i = 0; i <= a.length; i++) table.push(new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
      table[i][j] = a[i] && a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    const pairs = [];
    for (let i = 0, j = 0; i < a.length && j < b.length; ) {
      if (a[i] && a[i] === b[j]) {
        pairs.push([i, j]);
        i++;
        j++;
      } else if (table[i + 1][j] >= table[i][j + 1]) i++;
      else j++;
    }
    return pairs;
  }
  function missingPlaces(shorter, longer) {
    const pairs = matchedPairs(shorter, longer);
    if (pairs.length !== shorter.length) return null;
    const matched = new Set(pairs.map((pair) => pair[1]));
    const places = [];
    for (let i = 0; i < longer.length; i++) if (!matched.has(i)) places.push(i);
    return places;
  }
  var expressionKeys = (branch) => (branch.fields || []).map((f) => expressionText(f).toLowerCase());
  var nameKeys = (branch) => (branch.fields || []).map((f) => defaultName(f, branch).toLowerCase());
  var branchesOf = (stmt) => [stmt].concat((stmt.unions || []).map((u) => u.statement)).filter(Boolean);
  function alignStatement(owner, previous) {
    if (!owner.unions || !owner.unions.length) return;
    if (hasRuntimeColumns(owner) || owner.unions.some((u) => hasRuntimeColumns(u.statement))) return;
    const branches = branchesOf(owner);
    branches.forEach((b) => {
      if (!b.fields) b.fields = [];
    });
    const width = Math.max(...branches.map((b) => b.fields.length));
    if (branches.every((b) => b.fields.length === width)) return;
    const before = previous && (previous.unions || []).length === owner.unions.length ? branchesOf(previous) : null;
    const widest = branches.filter((b) => b.fields.length === width);
    const reference = widest.find((b) => {
      const old = before && before[branches.indexOf(b)];
      return old && (old.fields || []).length !== width;
    }) || widest[0];
    const oldReference = before && before[branches.indexOf(reference)];
    branches.forEach((branch, index) => {
      const count = branch.fields.length;
      if (count === width) return;
      const old = before && before[index];
      let places = null;
      if (old && (old.fields || []).length === width) places = missingPlaces(expressionKeys(branch), expressionKeys(old));
      if (!places && oldReference && (oldReference.fields || []).length === count)
        places = missingPlaces(expressionKeys(oldReference), expressionKeys(reference));
      if (!places) places = missingPlaces(nameKeys(branch), nameKeys(reference));
      if (!places || places.length !== width - count) return;
      for (const place of places) {
        const empty = nullField();
        if (branch === owner) empty.alias = defaultName(reference.fields[place], reference) || void 0;
        branch.fields.splice(place, 0, empty);
      }
    });
    normalizeUnionColumns(owner);
  }
  function nestedQueries(stmt) {
    const result = [];
    const walk = (clauses) => (clauses || []).forEach((clause) => {
      [clause, ...clause.joins || []].forEach((item) => {
        const source = item && item.source;
        if (!source) return;
        if (source.type === "Subquery" && source.query) result.push(source.query);
        else if (source.type === "JoinedTable") walk(source.clauses);
      });
    });
    branchesOf(stmt).forEach((branch) => walk(branch.from));
    return result;
  }
  function alignUnionColumns(pkg, previous) {
    (pkg && pkg.queries || []).forEach((query, index) => {
      if (query.type !== "Select") return;
      const old = previous && previous.queries && previous.queries[index];
      const visit = (stmt, before) => {
        alignStatement(stmt, before);
        const oldChildren = before ? nestedQueries(before) : [];
        nestedQueries(stmt).forEach((child, childIndex) => visit(child, oldChildren[childIndex] || null));
      };
      visit(query, old && old.type === "Select" ? old : null);
    });
  }

  // tools/bsl-form-analysis/bsl-query-schema.mjs
  function sdblCore() {
    return typeof globalThis !== "undefined" && globalThis.BslQueryBuilderCore ? globalThis.BslQueryBuilderCore : null;
  }
  function qsParse(text) {
    const core = sdblCore();
    if (!core) return { error: "\u043D\u0435\u0442 \u0440\u0430\u0437\u0431\u043E\u0440\u0449\u0438\u043A\u0430 \u0437\u0430\u043F\u0440\u043E\u0441\u043E\u0432" };
    const t = String(text).trim();
    if (!t) return { model: { queries: [emptyQuery()] } };
    try {
      const ast = core.parseSdbl(t);
      return { model: { queries: ast.queries } };
    } catch (err) {
      return { error: String(err && err.message || err) };
    }
  }
  function emptyQuery() {
    return { type: "Select", fields: [], from: [] };
  }
  var JOIN = { Left: "\u041B\u0435\u0432\u043E\u0435\u0412\u043D\u0435\u0448\u043D\u0435\u0435", Right: "\u041F\u0440\u0430\u0432\u043E\u0435\u0412\u043D\u0435\u0448\u043D\u0435\u0435", Full: "\u041F\u043E\u043B\u043D\u043E\u0435\u0412\u043D\u0435\u0448\u043D\u0435\u0435", Inner: "\u0412\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0435\u0435" };
  var JOIN_BACK = Object.fromEntries(Object.entries(JOIN).map(([k, v]) => [v.toLowerCase(), k]));

  // tools/bsl-form-analysis/query-check.mjs
  var KINDS = [
    ["\u0421\u043F\u0440\u0430\u0432\u043E\u0447\u043D\u0438\u043A", "Catalog", "Catalogs", "Catalog"],
    ["\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442", "Document", "Documents", "Document"],
    ["\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0421\u0432\u0435\u0434\u0435\u043D\u0438\u0439", "InformationRegister", "InformationRegisters", "InformationRegister"],
    ["\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u041D\u0430\u043A\u043E\u043F\u043B\u0435\u043D\u0438\u044F", "AccumulationRegister", "AccumulationRegisters", "AccumulationRegister"],
    ["\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0411\u0443\u0445\u0433\u0430\u043B\u0442\u0435\u0440\u0438\u0438", "AccountingRegister", "AccountingRegisters", "AccountingRegister"],
    ["\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0420\u0430\u0441\u0447\u0435\u0442\u0430", "CalculationRegister", "CalculationRegisters", "CalculationRegister"],
    ["\u041F\u043B\u0430\u043D\u0412\u0438\u0434\u043E\u0432\u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A", "ChartOfCharacteristicTypes", "ChartsOfCharacteristicTypes", "ChartOfCharacteristicTypes"],
    ["\u041F\u043B\u0430\u043D\u0421\u0447\u0435\u0442\u043E\u0432", "ChartOfAccounts", "ChartsOfAccounts", "ChartOfAccounts"],
    ["\u041F\u043B\u0430\u043D\u0412\u0438\u0434\u043E\u0432\u0420\u0430\u0441\u0447\u0435\u0442\u0430", "ChartOfCalculationTypes", "ChartsOfCalculationTypes", "ChartOfCalculationTypes"],
    ["\u041F\u0435\u0440\u0435\u0447\u0438\u0441\u043B\u0435\u043D\u0438\u0435", "Enum", "Enums", "Enum"],
    ["\u041F\u043B\u0430\u043D\u041E\u0431\u043C\u0435\u043D\u0430", "ExchangePlan", "ExchangePlans", "ExchangePlan"],
    ["\u0411\u0438\u0437\u043D\u0435\u0441\u041F\u0440\u043E\u0446\u0435\u0441\u0441", "BusinessProcess", "BusinessProcesses", "BusinessProcess"],
    ["\u0417\u0430\u0434\u0430\u0447\u0430", "Task", "Tasks", "Task"],
    ["\u0416\u0443\u0440\u043D\u0430\u043B\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u043E\u0432", "DocumentJournal", "DocumentJournals", ""],
    ["\u041A\u043E\u043D\u0441\u0442\u0430\u043D\u0442\u0430", "Constant", "Constants", ""],
    ["\u041F\u043E\u0441\u043B\u0435\u0434\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C", "Sequence", "Sequences", ""],
    ["\u041A\u0440\u0438\u0442\u0435\u0440\u0438\u0439\u041E\u0442\u0431\u043E\u0440\u0430", "FilterCriterion", "FilterCriteria", ""]
  ];
  var KIND = /* @__PURE__ */ new Map();
  for (const k of KINDS) {
    KIND.set(k[0].toLowerCase(), k);
    KIND.set(k[1].toLowerCase(), k);
  }
  var OBJECT_DIRS = /* @__PURE__ */ new Set(["Catalogs", "Documents", "ChartsOfCharacteristicTypes", "ChartsOfAccounts", "ChartsOfCalculationTypes", "ExchangePlans", "BusinessProcesses", "Tasks"]);
  var OBJECT_EXTRA = [
    "\u0421\u0441\u044B\u043B\u043A\u0430",
    "\u041F\u043E\u043C\u0435\u0442\u043A\u0430\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u044F",
    "\u041F\u0440\u0435\u0434\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0439",
    "\u0418\u043C\u044F\u041F\u0440\u0435\u0434\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0445\u0414\u0430\u043D\u043D\u044B\u0445",
    "\u0412\u0435\u0440\u0441\u0438\u044F\u0414\u0430\u043D\u043D\u044B\u0445",
    "\u041F\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0438\u0435",
    "\u041A\u043E\u0434",
    "\u041D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435",
    "\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u044C",
    "\u0412\u043B\u0430\u0434\u0435\u043B\u0435\u0446",
    "\u042D\u0442\u043E\u0413\u0440\u0443\u043F\u043F\u0430",
    "\u041D\u043E\u043C\u0435\u0440",
    "\u0414\u0430\u0442\u0430",
    "\u041F\u0440\u043E\u0432\u0435\u0434\u0435\u043D",
    "\u041C\u043E\u043C\u0435\u043D\u0442\u0412\u0440\u0435\u043C\u0435\u043D\u0438",
    "\u0421\u0442\u0430\u0440\u0442\u043E\u0432\u0430\u043D",
    "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D",
    "\u0412\u0435\u0434\u0443\u0449\u0430\u044F\u0417\u0430\u0434\u0430\u0447\u0430",
    "\u0412\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0430",
    "\u0411\u0438\u0437\u043D\u0435\u0441\u041F\u0440\u043E\u0446\u0435\u0441\u0441",
    "\u0422\u043E\u0447\u043A\u0430\u041C\u0430\u0440\u0448\u0440\u0443\u0442\u0430",
    "\u042D\u0442\u043E\u0442\u0423\u0437\u0435\u043B",
    "\u041D\u043E\u043C\u0435\u0440\u041E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043D\u043E\u0433\u043E",
    "\u041D\u043E\u043C\u0435\u0440\u041F\u0440\u0438\u043D\u044F\u0442\u043E\u0433\u043E",
    "\u0412\u0438\u0434",
    "\u0417\u0430\u043F\u0440\u0435\u0442\u0438\u0442\u044C\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0438\u0435\u0412\u041D\u043E\u0432\u044B\u0445\u0417\u0430\u043F\u0438\u0441\u044F\u0445",
    "\u041F\u043E\u0440\u044F\u0434\u043E\u043A",
    "\u0422\u0438\u043F\u0417\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
    "\u041F\u0435\u0440\u0438\u043E\u0434\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u044F\u0411\u0430\u0437\u043E\u0432\u044B\u0439",
    "\u0412\u0438\u0434\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E",
    "\u0417\u0430\u0431\u0430\u043B\u0430\u043D\u0441\u043E\u0432\u044B\u0439",
    "\u0412\u0438\u0434\u044B\u0421\u0443\u0431\u043A\u043E\u043D\u0442\u043E",
    "\u0411\u0430\u0437\u043E\u0432\u044B\u0435\u0412\u0438\u0434\u044B\u0420\u0430\u0441\u0447\u0435\u0442\u0430",
    "\u0412\u0435\u0434\u0443\u0449\u0438\u0435\u0412\u0438\u0434\u044B\u0420\u0430\u0441\u0447\u0435\u0442\u0430",
    "\u0412\u044B\u0442\u0435\u0441\u043D\u044F\u044E\u0449\u0438\u0435\u0412\u0438\u0434\u044B\u0420\u0430\u0441\u0447\u0435\u0442\u0430",
    "\u0422\u043E\u0447\u043A\u0438\u041C\u0430\u0440\u0448\u0440\u0443\u0442\u0430"
  ];
  var REGISTER_EXTRA = ["\u041F\u0435\u0440\u0438\u043E\u0434", "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440", "\u041D\u043E\u043C\u0435\u0440\u0421\u0442\u0440\u043E\u043A\u0438", "\u0410\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C", "\u0412\u0438\u0434\u0414\u0432\u0438\u0436\u0435\u043D\u0438\u044F", "\u041C\u043E\u043C\u0435\u043D\u0442\u0412\u0440\u0435\u043C\u0435\u043D\u0438", "\u041F\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0438\u0435"];
  var OBJECT_TABLES = ["\u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F", "\u043F\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0438\u044F", "\u0432\u0438\u0434\u044B\u0441\u0443\u0431\u043A\u043E\u043D\u0442\u043E", "\u0431\u0430\u0437\u043E\u0432\u044B\u0435\u0432\u0438\u0434\u044B\u0440\u0430\u0441\u0447\u0435\u0442\u0430", "\u0432\u0435\u0434\u0443\u0449\u0438\u0435\u0432\u0438\u0434\u044B\u0440\u0430\u0441\u0447\u0435\u0442\u0430", "\u0432\u044B\u0442\u0435\u0441\u043D\u044F\u044E\u0449\u0438\u0435\u0432\u0438\u0434\u044B\u0440\u0430\u0441\u0447\u0435\u0442\u0430", "\u0441\u043E\u0441\u0442\u0430\u0432", "\u0442\u043E\u0447\u043A\u0438\u043C\u0430\u0440\u0448\u0440\u0443\u0442\u0430", "\u0437\u0430\u0434\u0430\u0447\u0438\u043F\u043E\u0438\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044E"];
  var PERIODS = ["\u0421\u0435\u043A\u0443\u043D\u0434\u0430", "\u041C\u0438\u043D\u0443\u0442\u0430", "\u0427\u0430\u0441", "\u0414\u0435\u043D\u044C", "\u041D\u0435\u0434\u0435\u043B\u044F", "\u0414\u0435\u043A\u0430\u0434\u0430", "\u041C\u0435\u0441\u044F\u0446", "\u041A\u0432\u0430\u0440\u0442\u0430\u043B", "\u041F\u043E\u043B\u0443\u0433\u043E\u0434\u0438\u0435", "\u0413\u043E\u0434"];
  var RESOURCE_SUFFIXES = ["", "\u041E\u0441\u0442\u0430\u0442\u043E\u043A", "\u041D\u0430\u0447\u0430\u043B\u044C\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A", "\u041A\u043E\u043D\u0435\u0447\u043D\u044B\u0439\u041E\u0441\u0442\u0430\u0442\u043E\u043A", "\u041F\u0440\u0438\u0445\u043E\u0434", "\u0420\u0430\u0441\u0445\u043E\u0434", "\u041E\u0431\u043E\u0440\u043E\u0442"];
  var ENGLISH_FIELDS = [
    "Ref",
    "DeletionMark",
    "Predefined",
    "PredefinedDataName",
    "DataVersion",
    "Presentation",
    "Code",
    "Description",
    "Parent",
    "Owner",
    "IsFolder",
    "Number",
    "Date",
    "Posted",
    "PointInTime",
    "Started",
    "Completed",
    "HeadTask",
    "Executed",
    "BusinessProcess",
    "RoutePoint",
    "ThisNode",
    "SentNo",
    "ReceivedNo",
    "Order",
    "ValueType",
    "ActionPeriodIsBasic",
    "ExtDimensionType",
    "OffBalance",
    "Kind",
    "ExtDimensionTypes",
    "BaseCalculationTypes",
    "LeadingCalculationTypes",
    "DisplacingCalculationTypes",
    "RoutePoints",
    "LineNumber",
    "Period",
    "Recorder",
    "Active",
    "RecordType",
    "Type",
    "Account",
    "Value",
    "Name"
  ];
  var ENGLISH_PERIODS = ["Second", "Minute", "Hour", "Day", "Week", "TenDays", "Month", "Quarter", "HalfYear", "Year"];
  var ENGLISH_SUFFIXES = ["Balance", "OpeningBalance", "ClosingBalance", "Receipt", "Expense", "Turnover"];
  var ENGLISH_VIRTUAL = { slicelast: "\u0421\u0440\u0435\u0437\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0445", slicefirst: "\u0421\u0440\u0435\u0437\u041F\u0435\u0440\u0432\u044B\u0445", balance: "\u041E\u0441\u0442\u0430\u0442\u043A\u0438", turnovers: "\u041E\u0431\u043E\u0440\u043E\u0442\u044B", balanceandturnovers: "\u041E\u0441\u0442\u0430\u0442\u043A\u0438\u0418\u041E\u0431\u043E\u0440\u043E\u0442\u044B" };
  function queryStandardFieldNames(kind) {
    if (kind === "DocumentJournal") return [...ENGLISH_FIELDS, "\u0422\u0438\u043F", "\u041C\u043E\u043C\u0435\u043D\u0442\u0412\u0440\u0435\u043C\u0435\u043D\u0438", "\u0421\u0441\u044B\u043B\u043A\u0430", "\u041F\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0438\u0435"];
    return [...ENGLISH_FIELDS, ...kind.endsWith("Register") ? REGISTER_EXTRA : OBJECT_EXTRA];
  }
  var PERIOD_WORDS = new Set([...PERIODS, ...ENGLISH_PERIODS, "\u0414\u0435\u043D\u044C\u0413\u043E\u0434\u0430", "\u0414\u0435\u043D\u044C\u041D\u0435\u0434\u0435\u043B\u0438", "\u0414\u0435\u043D\u044C\u041C\u0435\u0441\u044F\u0446\u0430", "DayOfYear", "WeekDay"].map((x) => x.toLowerCase()));
  var FUNCTIONS = /* @__PURE__ */ new Set([
    "\u0417\u041D\u0410\u0427\u0415\u041D\u0418\u0415",
    "VALUE",
    "\u0422\u0418\u041F",
    "TYPE",
    "\u0422\u0418\u041F\u0417\u041D\u0410\u0427\u0415\u041D\u0418\u042F",
    "VALUETYPE",
    "\u0412\u042B\u0420\u0410\u0417\u0418\u0422\u042C",
    "CAST",
    "\u0415\u0421\u0422\u042CNULL",
    "ISNULL",
    "\u041F\u0420\u0415\u0414\u0421\u0422\u0410\u0412\u041B\u0415\u041D\u0418\u0415",
    "PRESENTATION",
    "\u041F\u0420\u0415\u0414\u0421\u0422\u0410\u0412\u041B\u0415\u041D\u0418\u0415\u0421\u0421\u042B\u041B\u041A\u0418",
    "REFPRESENTATION",
    "\u041F\u041E\u0414\u0421\u0422\u0420\u041E\u041A\u0410",
    "SUBSTRING",
    "\u0414\u0410\u0422\u0410\u0412\u0420\u0415\u041C\u042F",
    "DATETIME",
    "\u0413\u041E\u0414",
    "YEAR",
    "\u041A\u0412\u0410\u0420\u0422\u0410\u041B",
    "QUARTER",
    "\u041C\u0415\u0421\u042F\u0426",
    "MONTH",
    "\u0414\u0415\u041D\u042C\u0413\u041E\u0414\u0410",
    "DAYOFYEAR",
    "\u0414\u0415\u041D\u042C",
    "DAY",
    "\u0414\u0415\u041D\u042C\u041C\u0415\u0421\u042F\u0426\u0410",
    "\u041D\u0415\u0414\u0415\u041B\u042F",
    "WEEK",
    "\u0414\u0415\u041D\u042C\u041D\u0415\u0414\u0415\u041B\u0418",
    "WEEKDAY",
    "\u0427\u0410\u0421",
    "HOUR",
    "\u041C\u0418\u041D\u0423\u0422\u0410",
    "MINUTE",
    "\u0421\u0415\u041A\u0423\u041D\u0414\u0410",
    "SECOND",
    "\u041D\u0410\u0427\u0410\u041B\u041E\u041F\u0415\u0420\u0418\u041E\u0414\u0410",
    "BEGINOFPERIOD",
    "\u041A\u041E\u041D\u0415\u0426\u041F\u0415\u0420\u0418\u041E\u0414\u0410",
    "ENDOFPERIOD",
    "\u0414\u041E\u0411\u0410\u0412\u0418\u0422\u042C\u041A\u0414\u0410\u0422\u0415",
    "DATEADD",
    "\u0420\u0410\u0417\u041D\u041E\u0421\u0422\u042C\u0414\u0410\u0422",
    "DATEDIFF",
    "\u0421\u0423\u041C\u041C\u0410",
    "SUM",
    "\u041C\u0410\u041A\u0421\u0418\u041C\u0423\u041C",
    "MAX",
    "\u041C\u0418\u041D\u0418\u041C\u0423\u041C",
    "MIN",
    "\u0421\u0420\u0415\u0414\u041D\u0415\u0415",
    "AVG",
    "\u041A\u041E\u041B\u0418\u0427\u0415\u0421\u0422\u0412\u041E",
    "COUNT",
    "\u0410\u0412\u0422\u041E\u041D\u041E\u041C\u0415\u0420\u0417\u0410\u041F\u0418\u0421\u0418",
    "RECORDAUTONUMBER",
    "\u0423\u041D\u0418\u041A\u0410\u041B\u042C\u041D\u042B\u0419\u0418\u0414\u0415\u041D\u0422\u0418\u0424\u0418\u041A\u0410\u0422\u041E\u0420",
    "UUID",
    "\u0420\u0410\u0417\u041C\u0415\u0420\u0425\u0420\u0410\u041D\u0418\u041C\u042B\u0425\u0414\u0410\u041D\u041D\u042B\u0425",
    "STOREDDATASIZE",
    "\u0421\u0422\u0420\u0414\u041B\u0418\u041D\u0410",
    "\u0414\u041B\u0418\u041D\u0410\u0421\u0422\u0420\u041E\u041A\u0418",
    "STRINGLENGTH",
    "\u0421\u041E\u041A\u0420\u041B",
    "TRIML",
    "\u0421\u041E\u041A\u0420\u041F",
    "TRIMR",
    "\u0421\u041E\u041A\u0420\u041B\u041F",
    "TRIMALL",
    "\u041B\u0415\u0412",
    "LEFT",
    "\u041F\u0420\u0410\u0412",
    "RIGHT",
    "\u0421\u0422\u0420\u041D\u0410\u0419\u0422\u0418",
    "STRFIND",
    "\u0412\u0420\u0415\u0413",
    "UPPER",
    "\u041D\u0420\u0415\u0413",
    "LOWER",
    "\u0421\u0422\u0420\u0417\u0410\u041C\u0415\u041D\u0418\u0422\u042C",
    "STRREPLACE",
    "ACOS",
    "ASIN",
    "ATAN",
    "COS",
    "SIN",
    "TAN",
    "EXP",
    "LOG",
    "LOG10",
    "POW",
    "SQRT",
    "\u041E\u041A\u0420",
    "ROUND",
    "\u0426\u0415\u041B",
    "INT",
    "\u0410\u0411\u0421",
    "ABS",
    "\u0421\u0422\u0420\u041E\u041A\u0410",
    "STRING",
    "\u0427\u0418\u0421\u041B\u041E",
    "NUMBER",
    "\u0414\u0410\u0422\u0410",
    "DATE",
    "\u0411\u0423\u041B\u0415\u0412\u041E",
    "BOOLEAN",
    "\u0425\u0415\u0428",
    "HASH"
  ]);
  var REF_TABLE = {
    CatalogRef: "\u0421\u043F\u0440\u0430\u0432\u043E\u0447\u043D\u0438\u043A",
    DocumentRef: "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442",
    ChartOfCharacteristicTypesRef: "\u041F\u043B\u0430\u043D\u0412\u0438\u0434\u043E\u0432\u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A",
    ChartOfAccountsRef: "\u041F\u043B\u0430\u043D\u0421\u0447\u0435\u0442\u043E\u0432",
    ChartOfCalculationTypesRef: "\u041F\u043B\u0430\u043D\u0412\u0438\u0434\u043E\u0432\u0420\u0430\u0441\u0447\u0435\u0442\u0430",
    ExchangePlanRef: "\u041F\u043B\u0430\u043D\u041E\u0431\u043C\u0435\u043D\u0430",
    BusinessProcessRef: "\u0411\u0438\u0437\u043D\u0435\u0441\u041F\u0440\u043E\u0446\u0435\u0441\u0441",
    TaskRef: "\u0417\u0430\u0434\u0430\u0447\u0430"
  };
  var refTable = (type) => {
    const m = /^cfg:([A-Za-z]+)\.([^.]+)$/.exec(String(type));
    return m && REF_TABLE[m[1]] ? REF_TABLE[m[1]] + "." + m[2] : null;
  };
  var VALUE_DIRS = /* @__PURE__ */ new Set(["Enums", "Catalogs", "ChartsOfCharacteristicTypes", "ChartsOfAccounts", "ChartsOfCalculationTypes"]);
  var templated = (s) => /[#%{}&]/.test(String(s));
  function checkQuery(text, meta, opts = {}) {
    const out = { problems: [], params: /* @__PURE__ */ new Map(), syntax: null, balancePeriods: /* @__PURE__ */ new Map() };
    if (!sdblCore()) return out;
    const parsed = qsParse(text);
    if (parsed.error) {
      const m = /^(.*?)(?:,\s*строка (\d+), колонка (\d+))?$/s.exec(parsed.error);
      out.syntax = { message: m[1], line: m[2] ? +m[2] : 1, col: m[3] ? +m[3] : 1 };
      return out;
    }
    const lineOf = (needle) => {
      const at = text.toLowerCase().indexOf(needle.toLowerCase());
      return at < 0 ? 1 : text.slice(0, at).split("\n").length;
    };
    const none = () => [];
    const problem = (message, needle, name, candidates = none, kind) => {
      if (opts.fieldsOnly && kind !== "missingField") return;
      out.problems.push({ message, line: lineOf(needle), name, candidates });
    };
    const tableCache = /* @__PURE__ */ new Map();
    const table = (name) => {
      const key = name.toLowerCase();
      if (!tableCache.has(key)) tableCache.set(key, meta.resolveTable ? meta.resolveTable(name) : resolveTable(name, meta, out, lineOf));
      return tableCache.get(key);
    };
    const listed = (name) => {
      if (meta.resolveTable || !meta.list) return true;
      const [word, object] = name.split("."), list = meta.list(KIND.get(word.toLowerCase())?.[2]);
      return !list || list.has(object.toLowerCase());
    };
    const temps = /* @__PURE__ */ new Map();
    const walk = (node, aliases) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        for (const x of node) walk(x, aliases);
        return;
      }
      if (node.type === "Select") {
        select(node, aliases);
        return;
      }
      if (node.type === "Parameter" && node.name) out.params.set(String(node.name).toLowerCase(), node.name);
      if (node.type === "FunctionCall") {
        const fn = String(node.name || "");
        if (/^(значение|value)$/i.test(fn)) {
          value(node.args && node.args[0]);
          return;
        }
        if (/^(тип|type)$/i.test(fn)) return;
        if (fn && !templated(fn) && !FUNCTIONS.has(fn.toUpperCase())) problem('\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0444\u0443\u043D\u043A\u0446\u0438\u044F "' + fn + '"', fn + "(", fn);
        if (/^(выразить|cast)$/i.test(fn)) {
          walk(node.args && node.args[0], aliases);
          return;
        }
      }
      if (node.type === "TableProjection") {
        walk(node.expression, aliases);
        const sections = opts.fieldsOnly && aliases && projectedMember(node.expression, aliases)?.tabular;
        const section = sections?.length === 1 && table(sections[0]);
        if (section?.fields) {
          const scope = /* @__PURE__ */ new Map([["", section]]);
          scope.complete = scope.checkUndefined = true;
          scope.outer = aliases;
          walk(node.fields, scope);
        }
        return;
      }
      if (node.type === "BinaryOp" && /^(REFS|ССЫЛКА)$/i.test(String(node.operator))) {
        walk(node.left, aliases);
        return;
      }
      if (node.type === "CompoundIdentifier" && aliases && node.parts.length >= 2) field(node.parts, aliases);
      if (opts.fieldsOnly && node.type === "Identifier" && aliases) unqualified(node.name, aliases);
      for (const [k, v] of Object.entries(node)) if (k !== "source" && v && typeof v === "object") walk(v, aliases);
    };
    const value = (arg) => {
      if (opts.fieldsOnly) return;
      if (!arg || arg.type !== "CompoundIdentifier" || arg.parts.length !== 3 || templated(arg.parts.join("."))) return;
      const kind = KIND.get(String(arg.parts[0]).toLowerCase());
      if (!kind || !VALUE_DIRS.has(kind[2])) return;
      const path = arg.parts.join(".");
      const list = meta.list(kind[2]);
      if (!list) return;
      const object = list.get(String(arg.parts[1]).toLowerCase());
      if (!object) {
        problem("\u041F\u0440\u0435\u0434\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u043E\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E (" + path + ")", path, arg.parts[1], () => [...list.values()]);
        return;
      }
      const v = String(arg.parts[2]).toLowerCase();
      if (v === "\u043F\u0443\u0441\u0442\u0430\u044F\u0441\u0441\u044B\u043B\u043A\u0430" || v === "emptyref") return;
      const values = meta.values ? meta.values(kind[2], object) : null;
      if (values && !values.has(v)) problem("\u041F\u0440\u0435\u0434\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u043E\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E (" + path + ")", path, arg.parts[2], () => [...values.values()]);
    };
    const scopeOfAlias = (aliases, name) => {
      for (let scope = aliases; scope; scope = scope.outer) {
        if (scope.has(name)) return scope;
      }
      return void 0;
    };
    const sourceOfAlias = (aliases, name) => scopeOfAlias(aliases, name)?.get(name);
    const field = (parts, aliases, report = true) => {
      if (templated(parts.join("."))) return;
      const p0 = String(parts[0]).toLowerCase();
      const aliasScope = opts.fieldsOnly ? scopeOfAlias(aliases, p0) : aliases;
      const a = aliasScope?.get(p0);
      if (!a && opts.fieldsOnly) return unqualified(parts[0], aliases, parts.slice(1), report);
      if (!a) {
        if (opts.whole) undefinedAlias(parts, aliases);
        return;
      }
      const f = String(parts[1]);
      if (opts.fieldsOnly) {
        for (let scope = aliases; scope; scope = scope.outer) {
          if ([...scope.values()].some((source) => source.tabular?.has(p0))) {
            const path = parts.join(".");
            if (report) problem('\u0418\u043C\u044F \u0442\u0430\u0431\u043B\u0438\u0447\u043D\u043E\u0439 \u0447\u0430\u0441\u0442\u0438 \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u0435\u0442 \u0441 \u043F\u0441\u0435\u0432\u0434\u043E\u043D\u0438\u043C\u043E\u043C \u0432 \u043F\u043E\u043B\u0435 "' + path + '"', path, f, none, "missingField");
            return;
          }
          if (scope === aliasScope) break;
        }
      }
      if (!a.fields || f === "*") return;
      if (!a.fields.has(f.toLowerCase())) {
        const kind = KIND.get(p0);
        if (kind && parts.length === 2 && meta.list?.(kind[2])?.has(f.toLowerCase())) return;
        const path = parts[0] + "." + f;
        if (report) problem('\u041F\u043E\u043B\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E "' + path + '"', path, f, () => [...a.fields.values()], "missingField");
        return;
      }
      return follow(a, f, parts.slice(2), parts.slice(0, 2), report);
    };
    const memberInfo = (source, key) => ({ types: source.types?.get(key), tabular: source.tabular?.get(key) });
    const combineMembers = (members) => ({
      types: members.every((member) => member?.types) ? [...new Set(members.flatMap((member) => member.types))] : void 0,
      tabular: [...new Set(members.flatMap((member) => member?.tabular || []))]
    });
    const follow = (a, f, parts, prefix, report) => {
      if (report && !parts.length) return;
      let member = memberInfo(a, f.toLowerCase());
      for (let i = 0; i < parts.length; i++) {
        const n = String(parts[i]);
        const { types } = member;
        if (n === "*" || !types || !opts.fieldsOnly && !types.length) return;
        const key = n.toLowerCase();
        const targets = [...new Set(types)].map((type) => {
          const target = refTable(type);
          return target && listed(target) && table(target);
        });
        if (targets.some((target) => !target?.fields)) return;
        const matches = targets.filter((target) => target.fields.has(key));
        if (!matches.length) {
          const path = prefix.concat(parts.slice(0, i + 1)).join(".");
          if (report) problem(
            '\u041F\u043E\u043B\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E "' + path + '"',
            path,
            n,
            () => [...new Set(targets.flatMap((target) => [...target.fields.values()]))],
            "missingField"
          );
          return;
        }
        if (report && i === parts.length - 1) return;
        member = combineMembers(matches.map((target) => memberInfo(target, key)));
      }
      return member;
    };
    const unqualified = (name, aliases, tail = [], report = true) => {
      if (!name || name === "*" || templated(name)) return;
      const key = String(name).toLowerCase();
      if (KIND.has(key) || PERIOD_WORDS.has(key)) return;
      for (let scope = aliases; scope; scope = scope.outer) {
        if (!scope.complete || !scope.checkUndefined || report && scope.columns?.has(key)) return;
        const sources = [...scope.values()].filter((x) => x.fields?.has(key));
        if (sources.length) {
          return sources.length === 1 ? follow(sources[0], name, tail, [name], report) : void 0;
        }
      }
      if (report) problem('\u041F\u043E\u043B\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E "' + name + '"', name, name, none, "missingField");
    };
    const undefinedAlias = (parts, aliases) => {
      const p0 = String(parts[0]).toLowerCase();
      if (KIND.has(p0) || !aliases.checkUndefined) return;
      for (let s = aliases; s; s = s.outer) {
        if (!s.complete || s.has(p0) || s.columns && s.columns.has(p0)) return;
        for (const x of s.values()) if (x.fields && x.fields.has(p0)) return;
      }
      problem('\u041D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D \u043F\u0441\u0435\u0432\u0434\u043E\u043D\u0438\u043C "' + parts[0] + '"', parts[0] + "." + parts[1], parts[0], () => [...aliases.keys()]);
    };
    const projectionName = ({ alias, expression: e }) => {
      if (alias) return alias;
      if (e?.type === "CompoundIdentifier" && e.parts.length === 2 && e.parts[1] !== "*") return e.parts[1];
      if (e?.type === "Identifier" && e.name !== "*") return e.name;
      return null;
    };
    const columns = (st) => {
      const cols = /* @__PURE__ */ new Map();
      for (const f of st.fields || []) {
        const name = projectionName(f);
        if (!name || templated(name)) return null;
        cols.set(name.toLowerCase(), name);
      }
      return cols.size ? cols : null;
    };
    const projectedReference = (target, length) => {
      if (target?.type !== "CompoundIdentifier" || target.parts.length !== length) return void 0;
      const objectKind = KIND.get(target.parts[0].toLowerCase())?.[3];
      const kind = objectKind && objectKind + "Ref";
      if (REF_TABLE[kind]) return { types: ["cfg:" + kind + "." + target.parts[1]] };
    };
    const projectedMember = (e, aliases) => {
      if (e?.type === "Identifier") return unqualified(e.name, aliases, [], false);
      if (e?.type === "CompoundIdentifier") return field(e.parts, aliases, false);
      if (e?.type === "Literal" || e?.type === "Parameter") return { types: [] };
      if (e?.type === "TableProjection") return projectedMember(e.expression, aliases);
      if (e?.type === "FunctionCall" && /^(выразить|cast)$/i.test(e.name)) {
        const target = e.args?.[1];
        const reference = projectedReference(target, 2);
        if (reference || !opts.fieldsOnly) return reference;
        if (/^(число|number|строка|string|булево|boolean|дата|date|datetime)$/i.test(target?.name || "")) return { types: [] };
      }
      if (!opts.fieldsOnly) return void 0;
      if (e?.type === "CaseWhen") {
        const results = e.cases.map((branch) => projectedMember(branch.then, aliases));
        if (e.else) results.push(projectedMember(e.else, aliases));
        return combineMembers(results);
      }
      if (e?.type === "Aggregate") {
        if (e.aggregateType === "Min" || e.aggregateType === "Max") return projectedMember(e.expression, aliases);
        if (["Count", "Sum", "Avg"].includes(e.aggregateType)) return { types: [] };
      }
      if (e?.type === "FunctionCall") {
        if (/^(значение|value)$/i.test(e.name)) return projectedReference(e.args?.[0], 3);
        if (/^(естьnull|isnull)$/i.test(e.name) && e.args?.length === 2)
          return combineMembers(e.args.map((arg) => projectedMember(arg, aliases)));
      }
      return void 0;
    };
    const projectedName = (field2, aliases) => {
      const e = field2.expression;
      if (field2.alias || e?.type !== "CompoundIdentifier" || e.parts.includes("*")) return projectionName(field2);
      const from = sourceOfAlias(aliases, e.parts[0].toLowerCase()) ? 1 : 0;
      return e.parts.slice(from).join("");
    };
    const projection = (st, aliases, intoTemporary, unionMember = false) => {
      const shape = [];
      const groups = (st.fields || []).map((f) => {
        const name = projectedName(f, aliases);
        const e = f.expression;
        let sources;
        if (e?.type === "Identifier" && e.name === "*") sources = [...aliases.values()];
        if (e?.type === "CompoundIdentifier" && e.parts.length === 2 && e.parts[1] === "*") {
          sources = [aliases.get(e.parts[0].toLowerCase())];
        }
        if (!sources) {
          if (name ? templated(name) : !unionMember && !(intoTemporary && e?.type === "TableProjection")) return null;
          shape.push(null);
          return [{ name, ...projectedMember(e, aliases) }];
        }
        if (!sources.length || sources.some((source) => !source?.fields)) return null;
        shape.push(sources.map((source) => source.fields));
        return sources.flatMap((source) => {
          if (intoTemporary && source.physical) {
            if (source.tabular?.size) {
              const path = e.parts?.join(".") || "*";
              problem("\u0422\u0430\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u0447\u0430\u0441\u0442\u044C \u0432\u043E \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E\u0439 \u0442\u0430\u0431\u043B\u0438\u0446\u0435", path, path, none, "missingField");
            }
            return [];
          }
          return [...source.fields].map(([key, name2]) => ({ name: name2, ...memberInfo(source, key) }));
        });
      });
      const members = groups.flat();
      if (intoTemporary) {
        for (const member of members) {
          if (member?.tabular?.length) {
            const name = member.name || "INTO";
            problem("\u0422\u0430\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u0447\u0430\u0441\u0442\u044C \u0432\u043E \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E\u0439 \u0442\u0430\u0431\u043B\u0438\u0446\u0435", name, name, none, "missingField");
          }
        }
      }
      return groups.includes(null) ? null : { shape, members };
    };
    const projectedTable = (st, aliases, intoTemporary) => {
      const first = projection(st, aliases, intoTemporary);
      const branches = (aliases.unionBranches || []).map(({ statement: statement2, scope }) => projection(statement2, scope, intoTemporary, true));
      if (!first) return { fields: null };
      const sameShape = branches.every((branch) => branch && branch.members.length === first.members.length && branch.shape.length === first.shape.length && first.shape.every((sources, i) => {
        const other = branch.shape[i];
        return sources ? other?.length === sources.length && sources.every((source, j) => source === other[j]) : other === null;
      }));
      const fields = /* @__PURE__ */ new Map(), types = /* @__PURE__ */ new Map(), tabular = /* @__PURE__ */ new Map();
      first.members.forEach((member, index) => {
        if (!member.name) return;
        const key = member.name.toLowerCase();
        const merged = sameShape ? combineMembers([member, ...branches.map((branch) => branch.members[index])]) : member;
        fields.set(key, member.name);
        if ((!branches.length || sameShape) && merged.types) types.set(key, merged.types);
        if (merged.tabular?.length) tabular.set(key, merged.tabular);
      });
      return { fields, types, tabular };
    };
    const condition = (node, fields, tableName) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        for (const x of node) condition(x, fields, tableName);
        return;
      }
      if (node.type === "Select") {
        walk(node, null);
        return;
      }
      if (node.type === "Parameter" && node.name) out.params.set(String(node.name).toLowerCase(), node.name);
      if (node.type === "FunctionCall" && /^(значение|value|тип|type)$/i.test(String(node.name))) {
        if (/^(значение|value)$/i.test(String(node.name))) value(node.args && node.args[0]);
        return;
      }
      let name = null;
      if (node.type === "Identifier") name = node.name;
      else if (node.type === "CompoundIdentifier") name = node.parts[0];
      if (name != null) {
        const l = String(name).toLowerCase();
        if (!templated(name) && name !== "*" && !PERIOD_WORDS.has(l) && !KIND.has(l) && !fields.has(l))
          problem('\u041F\u043E\u043B\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E "' + name + '" \u0432 \u0443\u0441\u043B\u043E\u0432\u0438\u0438 \u0432\u0438\u0440\u0442\u0443\u0430\u043B\u044C\u043D\u043E\u0439 \u0442\u0430\u0431\u043B\u0438\u0446\u044B ' + tableName, String(name), String(name), () => [...fields.values()]);
        return;
      }
      for (const v of Object.values(node)) if (v && typeof v === "object") condition(v, fields, tableName);
    };
    const select = (st, outer, member = false, unionColumns = void 0) => {
      const hasSources = (st.from || []).length > 0;
      const aliases = /* @__PURE__ */ new Map();
      aliases.outer = opts.fieldsOnly && !hasSources ? null : outer || null;
      aliases.complete = true;
      const source = (s) => {
        if (!s || !s.source) return;
        const src = s.source;
        let alias = s.alias;
        let description, physical = false;
        if (src.type === "Table" && src.name) {
          const name = String(src.name);
          const parts = name.split(".");
          if (parts.length === 1 && !templated(name)) {
            const l = name.toLowerCase();
            if (temps.has(l)) description = opts.whole ? temps.get(l) : null;
            else if (opts.closed && l !== "\u043A\u043E\u043D\u0441\u0442\u0430\u043D\u0442\u044B" && l !== "constants") problem('\u0422\u0430\u0431\u043B\u0438\u0446\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 "' + name + '"', name, name);
          } else {
            physical = true;
            const t = table(name);
            description = t;
            const period = src.params && src.params[0];
            if (parts.length === 3 && /^(регистрнакопления|accumulationregister|регистрбухгалтерии|accountingregister)$/i.test(parts[0]) && /^(остатки|balance)$/i.test(parts[2]) && period && period.type === "Parameter" && period.name) out.balancePeriods.set(String(period.name).toLowerCase(), name);
            if (t && t.condition && src.params && opts.whole) {
              condition(src.params[t.condition.index], t.condition.fields, name);
              walk(src.params.filter((_, i) => i !== t.condition.index), null);
            } else walk(src.params, null);
          }
          if (!alias) alias = parts.pop();
        } else if (src.type === "Subquery") {
          if (src.query?.type === "Select") {
            const selected = select(src.query, aliases);
            description = opts.fieldsOnly ? projectedTable(src.query, selected, false) : { fields: columns(src.query) };
          } else walk(src.query, aliases);
        }
        if (!description?.fields) aliases.complete = false;
        if (alias) aliases.set(String(alias).toLowerCase(), { ...description, physical });
        if (opts.fieldsOnly && s.on) walk(s.on, aliases);
        for (const j of s.joins || []) source(j);
      };
      aliases.checkUndefined = hasSources || opts.fieldsOnly;
      for (const s of st.from || []) source(s);
      aliases.columns = /* @__PURE__ */ new Map();
      for (const f of st.fields || []) {
        if (f.alias) aliases.columns.set(String(f.alias).toLowerCase(), f.alias);
        const e = f.expression;
        if (e && e.type === "CompoundIdentifier") aliases.columns.set(String(e.parts[e.parts.length - 1]).toLowerCase(), 1);
      }
      for (const [k, v] of Object.entries(st)) {
        if (k === "from") {
          if (!opts.fieldsOnly) for (const s of v || []) for (const j of [s, ...s.joins || []]) walk(j.on, aliases);
          continue;
        }
        if (k === "unions") {
          const names = opts.fieldsOnly && (unionColumns !== void 0 ? unionColumns : columns(st));
          if (opts.fieldsOnly) aliases.unionBranches = [];
          for (const { statement: statement2 } of v || []) {
            const scope = select(statement2, opts.fieldsOnly ? outer : aliases, true, names);
            if (opts.fieldsOnly) aliases.unionBranches.push({ statement: statement2, scope });
          }
          continue;
        }
        if (k === "orderBy" && opts.fieldsOnly && unionColumns !== void 0) {
          const projected = aliases.columns, complete = aliases.complete;
          aliases.columns = unionColumns;
          aliases.complete = !!unionColumns && complete;
          walk(v, aliases);
          aliases.columns = projected;
          aliases.complete = complete;
          continue;
        }
        if (k === "fields" && opts.fieldsOnly) {
          const projected = aliases.columns;
          aliases.columns = null;
          walk(v, aliases);
          aliases.columns = projected;
          continue;
        }
        if (k === "totals") {
          const save = aliases.checkUndefined;
          aliases.checkUndefined = false;
          walk(v, aliases);
          aliases.checkUndefined = save;
          continue;
        }
        if (v && typeof v === "object") walk(v, aliases);
      }
      if (opts.whole && !opts.fieldsOnly) statement(st, aliases, member);
      return aliases;
    };
    const statement = (st, aliases, member) => {
      const fields = st.fields || [];
      const star = (q) => (q.fields || []).some((f) => f.expression && (f.expression.type === "Identifier" && f.expression.name === "*" || f.expression.type === "CompoundIdentifier" && f.expression.parts.includes("*")));
      if (!member) {
        const seen = /* @__PURE__ */ new Set();
        for (const f of fields) {
          if (!f.alias || templated(f.alias)) continue;
          const l = String(f.alias).toLowerCase();
          if (seen.has(l)) problem('\u041F\u043E\u0432\u0442\u043E\u0440\u044F\u044E\u0449\u0438\u0439\u0441\u044F \u043F\u0441\u0435\u0432\u0434\u043E\u043D\u0438\u043C \u043F\u043E\u043B\u044F "' + f.alias + '"', " " + f.alias, f.alias);
          seen.add(l);
        }
        const unions = st.unions || [];
        if (unions.length && !star(st)) {
          for (const u of unions) {
            const q = u.statement;
            if (!q || star(q) || (q.fields || []).length === fields.length) continue;
            const word = /ОБЪЕДИНИТЬ|UNION/i.exec(text);
            problem("\u0420\u0430\u0437\u043D\u043E\u0435 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043F\u043E\u043B\u0435\u0439 \u0432 \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u044F\u0435\u043C\u044B\u0445 \u0437\u0430\u043F\u0440\u043E\u0441\u0430\u0445", word ? word[0] : "", "\u041E\u0411\u042A\u0415\u0414\u0418\u041D\u0418\u0422\u042C");
            break;
          }
        }
      }
      const group = st.groupBy || [];
      if (group.length) {
        const keys = [];
        const plain = /* @__PURE__ */ new Set();
        const collect = (n) => {
          if (!n || typeof n !== "object") return;
          if (Array.isArray(n)) {
            n.forEach(collect);
            return;
          }
          if (n.type === "CompoundIdentifier") {
            keys.push(n.parts.map((x) => String(x).toLowerCase()));
            return;
          }
          if (n.type === "Identifier") {
            plain.add(String(n.name).toLowerCase());
            return;
          }
          for (const v of Object.values(n)) if (v && typeof v === "object") collect(v);
        };
        collect(group);
        if (keys.some((k) => templated(k.join("."))) || [...plain].some(templated)) return;
        if (keys.some((k) => !aliases.has(k[0]))) return;
        for (const f of fields) {
          const e = f.expression;
          if (!e || e.type !== "CompoundIdentifier" || e.parts.length < 2 || e.parts.includes("*") || templated(e.parts.join("."))) continue;
          const parts = e.parts.map((x) => String(x).toLowerCase());
          if (!aliases.has(parts[0]) || plain.has(parts[1])) continue;
          const ok = keys.some((k) => {
            if (k[0] !== parts[0]) return false;
            if (k.length === 2 && /^(ссылка|ref)$/.test(k[1])) return true;
            const n = Math.min(k.length, parts.length);
            return k.slice(0, n).join(".") === parts.slice(0, n).join(".");
          });
          if (!ok) problem('\u041F\u043E\u043B\u0435 "' + e.parts.join(".") + '" \u043D\u0435 \u0432\u0445\u043E\u0434\u0438\u0442 \u0432 \u0433\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u043A\u0443', e.parts.join("."), e.parts[e.parts.length - 1]);
        }
      }
    };
    for (const q of parsed.model.queries || []) {
      if (q.type === "Select") {
        const aliases = select(q, null);
        if (q.into && !templated(q.into)) {
          const description = opts.fieldsOnly ? projectedTable(q, aliases, true) : { fields: columns(q) };
          temps.set(String(q.into).toLowerCase(), description);
        }
      } else if (q.type === "DropTable" && q.tableName && !templated(q.tableName)) {
        const l = String(q.tableName).toLowerCase();
        if (!temps.has(l) && opts.closed) problem('\u0422\u0430\u0431\u043B\u0438\u0446\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 "' + q.tableName + '"', q.tableName, q.tableName);
        temps.delete(l);
      } else walk(q, null);
    }
    return out;
  }
  function resolveTable(name, meta, out, lineOf) {
    const parts = String(name).split(".");
    if (parts.length < 2 || /[%#&]/.test(name)) return null;
    const kind = KIND.get(parts[0].toLowerCase());
    if (!kind) return null;
    const [, , dir, std] = kind;
    const list = meta.list(dir);
    if (!list) return { fields: null };
    if (!list.has(parts[1].toLowerCase())) {
      out.problems.push({ message: '\u0422\u0430\u0431\u043B\u0438\u0446\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 "' + name + '"', line: lineOf(name), name: parts[1], candidates: () => [...list.values()] });
      return { fields: null };
    }
    const objName = list.get(parts[1].toLowerCase());
    const fields = /* @__PURE__ */ new Map();
    const types = /* @__PURE__ */ new Map();
    const add = (n) => {
      if (n) fields.set(String(n).toLowerCase(), n);
    };
    const typed = (a) => {
      add(a.name);
      if (a.types && a.types.length) types.set(String(a.name).toLowerCase(), a.types);
    };
    const done = (extra) => {
      for (const n of ENGLISH_FIELDS) add(n);
      return { fields, types, ...extra };
    };
    const english = /^[A-Za-z_\d]+$/.test(parts[2] || "");
    const standard = (k) => {
      if (k && meta.core) for (const f of meta.core.getStandardAttributes(k, {})) add(f.name);
    };
    if (OBJECT_DIRS.has(dir) || dir === "Enums") {
      const o = dir === "Enums" ? null : meta.object(dir, objName);
      if (dir !== "Enums" && !o) return { fields: null };
      if (parts.length === 2) {
        standard(std);
        for (const n of OBJECT_EXTRA) add(n);
        if (o) {
          for (const a of o.attributes) typed(a);
          for (const t of o.tabular) add(t.name);
        }
        for (const n of meta.extra ? meta.extra(dir, objName) : []) add(n);
        return done();
      }
      if (parts.length > 3) return { fields: null };
      const ts = o && o.tabular.find((t) => t.name.toLowerCase() === parts[2].toLowerCase());
      if (!ts) {
        if (english || OBJECT_TABLES.includes(parts[2].toLowerCase())) return { fields: null };
        out.problems.push({ message: '\u0422\u0430\u0431\u043B\u0438\u0446\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 "' + name + '"', line: lineOf(name), name: parts[2], candidates: () => o ? o.tabular.map((t) => t.name) : [] });
        return { fields: null };
      }
      standard("TabularSection");
      for (const a of ts.attributes) typed(a);
      add("\u041F\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0438\u0435");
      return done();
    }
    if (dir === "InformationRegisters" || dir === "AccumulationRegisters") {
      const r = meta.register(dir, objName);
      if (!r) return { fields: null };
      const own = [...r.dims, ...r.resources, ...r.attrs];
      const typedOwn = (names) => {
        for (const n of names) {
          const t = r.types && r.types.get(String(n).toLowerCase());
          if (t && t.length) types.set(String(n).toLowerCase(), t);
        }
      };
      if (parts.length === 2) {
        typedOwn(own);
        standard(std);
        for (const n of [...REGISTER_EXTRA, ...own]) add(n);
        for (const n of meta.extra ? meta.extra(dir, objName) : []) add(n);
        return done();
      }
      if (parts.length > 3) return { fields: null };
      const whole = /* @__PURE__ */ new Map();
      for (const n of [...REGISTER_EXTRA, ...own, ...ENGLISH_FIELDS, ...meta.extra ? meta.extra(dir, objName) : []]) whole.set(String(n).toLowerCase(), n);
      if (meta.core) for (const f of meta.core.getStandardAttributes(std, {})) whole.set(String(f.name).toLowerCase(), f.name);
      const virtuals = meta.core ? meta.core.getVirtualTables(std, objName, r.dims.map((n) => ({ name: n })), r.resources.map((n) => ({ name: n })), r.attrs.map((n) => ({ name: n })), { isPeriodic: r.periodic, registerTypeKind: r.turnovers ? "Turnovers" : "Balance" }) : [];
      const label = (ENGLISH_VIRTUAL[parts[2].toLowerCase()] || parts[2]).toLowerCase();
      const vt = virtuals.find((v) => String(v.label).toLowerCase() === label);
      if (!vt) {
        if (english || parts[2].toLowerCase() === "\u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F") return { fields: null };
        out.problems.push({ message: '\u0422\u0430\u0431\u043B\u0438\u0446\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 "' + name + '"', line: lineOf(name), name: parts[2], candidates: () => virtuals.map((v) => v.label) });
        return { fields: null };
      }
      for (const f of vt.children || []) add(f.name);
      for (const n of [...REGISTER_EXTRA, ...r.dims, ...r.attrs]) add(n);
      typedOwn([...r.dims, ...r.attrs]);
      for (const n of meta.extra ? meta.extra(dir, objName) : []) add(n);
      for (const p of PERIODS) add("\u041F\u0435\u0440\u0438\u043E\u0434" + p);
      for (const res of r.resources) for (const s of RESOURCE_SUFFIXES) add(res + s);
      for (const p of ENGLISH_PERIODS) add(p + "Period");
      for (const res of r.resources) for (const s of ENGLISH_SUFFIXES) add(res + s);
      const index = (vt.params || []).findIndex((x) => x.name === "\u0423\u0441\u043B\u043E\u0432\u0438\u0435");
      return done(index >= 0 ? { condition: { index, fields: whole } } : {});
    }
    if (parts.length > 2 && dir !== "AccountingRegisters" && dir !== "CalculationRegisters") return { fields: null };
    return { fields: null };
  }
  return __toCommonJS(stdin_exports);
})();
if (typeof module === 'object' && module.exports) { module.exports = BslQueryBuilderCore; globalThis.BslQueryBuilderCore ||= BslQueryBuilderCore; }
