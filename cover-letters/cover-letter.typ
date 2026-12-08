// Shared cover letter style, adapted from the past letters in Typst-Backup/Cover Letter.
//
// Layout it reproduces:
//   - 12pt header: bold small-caps name, bold date pushed to the right,
//     then location / email / phone (and any extra lines) one per line
//   - optional recipient block (bold small-caps name, then address lines)
//   - blank line, then the body at 14pt (the size most past letters used)
//   - "Sincerely," with the signature name underneath
//
// Usage (in a letter next to this file):
//   #import "cover-letter.typ": letter
//   #show: letter.with(company-greeting: "Dear Cummins Hiring Team,")
//   Body paragraphs...

#let letter(
  name: "Khoi Pham Anh",
  // Defaults to today in M/D/YYYY, like the past letters. Pass a string to fix it.
  date: datetime.today().display("[month padding:none]/[day padding:none]/[year]"),
  location: "Amherst, Massachusetts",
  email: "kapham@umass.edu",
  phone: "(917) 325 7675",
  // Extra header lines, e.g. ("Mechanical Engineer '27", "Commonwealth Honors College")
  extra: (),
  // Optional recipient: (name: "Dave Follette", lines: ("Director of ADDFab", "240 Thatcher Road"))
  recipient: none,
  company-greeting: "Dear Hiring Team,",
  closing: "Sincerely,",
  signature: "Khoi Anh Pham",
  body-size: 14pt,
  justify: false,
  body,
) = {
  set document(title: "Cover Letter - " + name, author: name)

  // Header block (12pt)
  [
    #set text(12pt)
    *#smallcaps(name)*
    #h(1fr)*#date*
    \
    #if location != none [#location \ ]
    #for line in extra [#line \ ]
    #email \
    #phone

    #if recipient != none [
      *#smallcaps(recipient.name)* \
      #recipient.lines.join(linebreak())
    ]
  ]
  v(1.2em)

  // Body
  set text(body-size)
  set par(justify: justify)

  [#company-greeting]
  parbreak()
  body
  parbreak()
  [#closing \ #signature]
}
