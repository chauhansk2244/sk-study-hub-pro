shared.js contains Firebase JS SDK 13.5.1 (Auth, Firestore, Messaging and AI Logic).
The website loads the bundle directly. Keep shared.js and the worker files beside index.html.
No npm install is needed to use the website.
To rebuild, copy shared-entry.js into an empty development directory and run
  npm install --save-exact firebase@13.5.1 esbuild@0.28.2
  npx esbuild shared-entry.js --bundle --platform=browser --minify --legal-comments=linked --outfile=shared.js
Copy the resulting JS and linked notices back to this directory.
