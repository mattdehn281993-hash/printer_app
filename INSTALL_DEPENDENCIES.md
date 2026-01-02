# 📦 Install Dependencies - Terminal Commands

## Quick Install (Copy & Paste All)

```bash
# 1. Install all npm dependencies
npm install

# 2. Create .env file (Windows PowerShell)
New-Item -Path .env -ItemType File -Force
Add-Content -Path .env -Value "VITE_SUPABASE_URL=your_supabase_url_here"
Add-Content -Path .env -Value "VITE_SUPABASE_ANON_KEY=your_supabase_key_here"

# 2. Create .env file (Linux/Mac)
cat > .env << EOF
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_ANON_KEY=your_supabase_key_here
EOF

# 3. Start development server
npm run dev
```

---

## Step-by-Step Installation

### Step 1: Install NPM Dependencies

```bash
npm install
```

**This installs:**
- `react@^19.2.0` - React library
- `react-dom@^19.2.0` - React DOM renderer
- `react-router-dom@^7.9.5` - Routing
- `@supabase/supabase-js@^2.79.0` - Supabase client
- `lucide-react@^0.552.0` - Icons
- `typescript@~5.8.2` - TypeScript
- `vite@^6.2.0` - Build tool
- `@vitejs/plugin-react@^5.0.0` - Vite React plugin

---

### Step 2: Create Environment File

#### **Windows (PowerShell):**
```powershell
# Create .env file
@"
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
"@ | Out-File -FilePath .env -Encoding utf8
```

#### **Windows (CMD):**
```cmd
echo VITE_SUPABASE_URL=https://your-project.supabase.co > .env
echo VITE_SUPABASE_ANON_KEY=your-anon-key-here >> .env
```

#### **Linux/Mac:**
```bash
cat > .env << 'EOF'
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
EOF
```

**Then edit `.env` and replace with your actual Supabase credentials.**

---

### Step 3: Get Supabase Credentials

1. Go to: https://app.supabase.com
2. Select your project
3. Go to **Settings** → **API**
4. Copy:
   - **Project URL** → Replace `VITE_SUPABASE_URL`
   - **anon/public key** → Replace `VITE_SUPABASE_ANON_KEY`

---

### Step 4: Start Development Server

```bash
npm run dev
```

**Expected output:**
```
  VITE v6.2.0  ready in 500 ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

---

## Verify Installation

### Check if dependencies installed:
```bash
npm list --depth=0
```

### Check if .env file exists:
```bash
# Windows
dir .env

# Linux/Mac
ls -la .env
```

### Check environment variables are loaded:
```bash
# Windows PowerShell
Get-Content .env

# Linux/Mac
cat .env
```

---

## Troubleshooting

### Error: `npm: command not found`
**Fix:** Install Node.js from https://nodejs.org/

### Error: `Cannot find module`
**Fix:** 
```bash
rm -rf node_modules package-lock.json
npm install
```

### Error: `VITE_SUPABASE_URL is not defined`
**Fix:**
1. Create `.env` file in project root
2. Add your Supabase credentials
3. Restart dev server: `npm run dev`

### Blank Purple Screen
**Check:**
1. Browser console (F12) for errors
2. Terminal for build errors
3. `.env` file exists and has correct values
4. `index.css` file exists (should be created automatically)

---

## Complete Setup Checklist

- [ ] Node.js installed (`node --version`)
- [ ] npm installed (`npm --version`)
- [ ] Run `npm install`
- [ ] Create `.env` file
- [ ] Add Supabase credentials to `.env`
- [ ] Verify `index.css` exists
- [ ] Run `npm run dev`
- [ ] Open http://localhost:3000
- [ ] Check browser console (F12) for errors

---

## Next Steps After Installation

1. ✅ Run database setup: `supabase/run_dependencies.sql` in Supabase SQL Editor
2. ✅ Create storage bucket: `template-images` in Supabase Dashboard
3. ✅ Test authentication flow
4. ✅ Deploy Edge Functions (optional)

