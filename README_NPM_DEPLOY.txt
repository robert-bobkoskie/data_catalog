NPM DEPLOY React App to GitHub GH-PAGES

=========================
NOTE:
=========================

1. Install gh-pages:
   npm install gh-pages --save-dev

2. Add homepage at the top level of package.json:
   "homepage": "https://<your-username>.github.io/<your-repo-name>"
   
   $ grep homepage package.json
  "homepage": "https://robert-bobkoskie.github.io/data_catalog",

3. Go to your project root (where package.json with
   your "homepage" line is located):
   cd ~/git/robert-bobkoskie/data_catalog

4. Build and deploy to GitHub Pages:
   npm run deploy

=========================
ERROR
=========================

$ npm install --save-dev gh-pages
npm error code ERESOLVE
npm error ERESOLVE unable to resolve dependency tree
npm error
npm error While resolving: data-catalog@0.1.0
npm error Found: react@18.3.1
npm error node_modules/react
npm error   react@"^18.3.1" from the root project
...


=========================
FIX and Deply: npm run deploy
=========================

This is a very common npm dependency conflict (`ERESOLVE`). It happens because an older library in your project (`react-vis@1.12.1`) expects an older version of React (`^16.8.3`), but your project is using **React 18.3.1**. Because npm v7+ enforces strict peer dependency checking by default, it halts the installation.

Since `gh-pages` is just a deployment tool and shouldn't conflict with your app code, you can easily bypass this strict check using one of two options:

### Option 1: Use `--legacy-peer-deps` (Recommended)
This tells npm to use the older peer dependency resolution behavior (like npm v6 did), which successfully bypasses the conflict without breaking your build:

$ npm install --save-dev gh-pages --legacy-peer-deps

### Option 2: Use `--force`
Alternatively, you can force npm to accept the resolution tree despite the mismatch:

$ npm install --save-dev gh-pages --force

### What to do next:
Once the installation completes successfully using one of the flags above, you can proceed with deploying your update:

1. Go to your project root (where package.json with
   your "homepage" line is located):
   $ cd ~/git/robert-bobkoskie/data_catalog
2. Run your deploy script:
   $ npm run deploy

2. Wait 1–2 minutes, then visit your live site (`[https://robert-bobkoskie.github.io/data_catalog/](https://robert-bobkoskie.github.io/data_catalog/)`) and press **`Ctrl + Shift + R`** for a hard refresh to see your latest changes!
