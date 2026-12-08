// Copy this file to "Cover Letter - <Company>.typ", fill it in, then run:
//   typst compile "Cover Letter - <Company>.typ"
#import "cover-letter.typ": letter

#show: letter.with(
  company-greeting: "Dear «Company» Hiring Team,",
  // date: "3/11/2025",                 // omit to use today's date
  // location: "Ho Chi Minh City, Viet Nam",
  // recipient: (name: "[Name]", lines: ("[Title]", "[Street]", "[City, ST ZIP]")),
  // justify: true,
)

I'm writing to express my interest in the «role» position at «Company». «Who you are and the one or two experiences that make you a fit.»

«Core strength paragraph: a concrete project (FSAE chassis, ASME drone, Cummins test stand) and what it shows.»

«Second strength paragraph: what you bring that's specific to this role.»

I look forward to sharing more of my projects in an interview.
