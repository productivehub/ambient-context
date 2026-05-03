# ambient-context — Next.js example

Minimal demo of `ambient-context`. Renders a list of product cards and a chat
button. Each card registers itself as ambient context only while it is in the
viewport. Clicking the chat button shows the exact string snapshot that would
be sent to the LLM at that moment.

## Run

From the repo root:

```bash
npm install
npm run build           # build the ambient-context package once
cd examples/nextjs
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000), scroll, and click
**Open chat** to inspect the snapshot.
