# Questions for Veola

The questions are in `Questions-for-Veola.pdf`. It has fill-in boxes, and it prints.

1. Fill it in with her. Save it in `docs/answers/`, which never goes to GitHub.
2. Read it back: `python tools/questions.py read docs/answers/FILE.pdf`
3. Make the changes in `content.js`, `kb.js` and `zone.js`.
4. Changed the site's words or the questions? Make a new PDF: `python tools/questions.py build`

For the PDF tools, install dependencies with `python -m pip install reportlab pypdf fonttools brotli` in a Python virtual environment. Node must also be available.

Part 1 has 16 questions. Part 2 has the emergency steps, the four heart explanations, the business answers and the library for her to approve as a nurse. Nothing goes live before Part 2 is done.
