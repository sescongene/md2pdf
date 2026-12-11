# Paperline

Paperline is a full-screen Markdown editor with a live PDF preview. It generates the PDF in your browser and downloads the same file the preview displays. Drafts and PDF settings reset when you open or refresh the page. Use **Blank draft** to clear the example and start writing.

## Run locally

Requires Node.js 22.13 or later.

```sh
npm ci
npm run dev
```

## Deploy

```sh
npm run build
```

Publish the contents of `dist/` on a static host. Use `npm run build` as the build command and `dist` as the output directory if your host builds from source. You can serve the build at a domain root or under a subdirectory. Use `npm run preview` to check the production build locally.

The app needs no account, environment variables, or processing server. The PDF engines and fonts are included in the static files and loaded from the same host.

## Document support

- Headings, paragraphs, bold and italic text, ordered and unordered lists, and links with absolute HTTP, HTTPS, email, or telephone destinations.
- Letter, Legal, and A4 pages. One margin applies to all four sides. Switching between inches and centimeters preserves the physical size.
- Six bundled Google Fonts covering Latin text. Font licenses ship in the `licenses/` folder.
- On narrow screens, switch between Markdown and PDF Preview using the view controls.
