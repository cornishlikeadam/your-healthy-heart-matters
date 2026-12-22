# Questions for Veola

The questions are in `Questions-for-Veola.pdf`. It has fill-in boxes, and it prints.

1. Fill it in with her. Save it in `docs/answers/`, which never goes to GitHub.
2. Read it back: `python tools/questions.py read docs/answers/FILE.pdf`
3. Make the changes in `content.js`, `kb.js` and `zone.js`.
4. Changed the site's words or the questions? Make a new PDF: `python tools/questions.py build`

For the PDF tools, install dependencies with `python -m pip install reportlab pypdf fonttools brotli` in a Python virtual environment. Node must also be available.

Part 1 has 16 questions. Part 2 has the emergency steps, the four heart explanations, the business answers and the library for her to approve as a nurse. Nothing goes live before Part 2 is done.

## New since that PDF was made
Please ask her to look at these too:
- The six sheets at `/take`. They tell people what to do in an emergency, how to take their pressure and how to make a house safer. Please check one line on the safer house sheet closely: when to stop and when to call 911.
- The four check-in answers on the home page, and the breathing guide.
- Watch rooms. People can talk in them without her reading it first. Is she comfortable with that? If not, start the site with `WATCH_ROOMS=0` and they disappear.
- The words we quoted from her first heart site, on her page. We name that site but don't link to it, because its old About page gives a price and a refund promise. Does she want it linked?
