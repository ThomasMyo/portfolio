# Cover letters

Typst sources for cover letters. This folder sits outside `docs/`, so nothing here is published to the site.

- `cover-letter.typ` holds the shared style, taken from the earlier letters: a 12pt header with the name in bold small caps and the date on the right, the contact lines, an optional recipient block, a 14pt body, and "Sincerely," with the signature.
- `_template.typ` is a starting point. Copy it to `Cover Letter - <Company>.typ` and fill it in.

Build a PDF:

```powershell
typst compile "cover-letters/Cover Letter - <Company>.typ"
```

Settings you can change per letter in `letter.with(...)`: `date`, `location`, `extra` (more header lines), `recipient`, `company-greeting`, `closing`, `signature`, `body-size`, `justify`.
