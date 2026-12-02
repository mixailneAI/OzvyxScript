# OzvyxScript 1.0.0 Beta → Release compatibility notes

These changes were made before the stable 1.0.0 contract was frozen. They are intentionally listed because they can affect programs that relied on Beta implementation quirks.

1. **Same-scope redeclarations now fail.** Replace a repeated declaration with assignment (`value = newValue`). Child-scope shadowing is still allowed.
2. **Choice namespace collisions are resolved.** Prefer `ChoiceName.Variant(...)` and qualified switch patterns. Unqualified aliases and patterns remain usable only when the alias is actually available and resolves to that Choice type; a colliding binding requires qualified constructor and pattern syntax. A Choice type can be called as `ChoiceName(...)` only if it has a payload variant named exactly like the Choice type.
3. **Unknown escapes now fail.** Use `\\` for a literal backslash. Unknown forms such as `\q` no longer silently become `q`.
4. **`len(Text)` counts Unicode code points.** For supplementary characters (for example emoji), results can differ from Beta's UTF-16 `.length` behavior.
5. **`text.reverse` preserves surrogate pairs.** It reverses code points, not grapheme clusters.
6. **Source locations are richer.** Token API objects have additive `column`, `start`, and `end` fields; `OzvyxError` has additive fields and formatted syntax errors may include a column.

No Beta compatibility mode is shipped. Review [`Russian-Docs/14-migration.md`](Russian-Docs/14-migration.md) and the normative [`spec/`](spec/).
