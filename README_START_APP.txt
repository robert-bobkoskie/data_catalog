# 1. Set Node in PATH (one-time per terminal session)
export PATH="/c/Users/rb868x/nodejs/node-v20.20.2-win-x64:$PATH"

# 2. Navigate to the project
cd /c/Users/rb868x/ATT-GIT/rbobkoskie1/BACKUP_2026/WEBPAGES/data_catalog

# 3. Install missing react-vis (it's in package.json but npm didn't resolve it)
npm install react-vis --legacy-peer-deps

# 4. Start the dev server
npm start

It will open at http://localhost:3000/data_catalog