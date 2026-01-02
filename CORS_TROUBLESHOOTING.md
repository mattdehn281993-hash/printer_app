# 🔧 CORS Troubleshooting Guide

## ✅ **Edge Function Deployed Successfully!**

The CORS fix has been deployed to `portal-printers` Edge Function (Version 24).

---

## 🚨 **If You're Still Seeing CORS Errors:**

### **1. Clear Browser Cache (IMPORTANT)**
Browsers cache OPTIONS preflight responses for 24 hours. You need to clear this cache:

**Chrome/Edge:**
1. Press `F12` to open DevTools
2. Right-click the refresh button
3. Click "Empty Cache and Hard Reload"

**Or:**
1. Press `Ctrl + Shift + Delete`
2. Select "Cached images and files"
3. Time range: "All time"
4. Click "Clear data"

**Firefox:**
1. Press `Ctrl + Shift + Delete`
2. Select "Cache"
3. Time range: "Everything"
4. Click "Clear Now"

### **2. Hard Refresh**
- **Windows:** `Ctrl + Shift + R`
- **Mac:** `Cmd + Shift + R`

### **3. Close and Reopen Browser Tab**
- Close the tab completely
- Open a new tab
- Navigate to the app again

### **4. Try Incognito/Private Mode**
- Open browser in Incognito/Private mode
- Navigate to `http://localhost:5173`
- This bypasses all cache

### **5. Check Edge Function Logs**
```bash
supabase functions logs portal-printers --tail
```

Look for:
- "OPTIONS preflight request received from origin: http://localhost:5173"
- Any error messages

---

## 🔍 **Verify CORS is Working:**

### **Test OPTIONS Request Manually:**

Open browser console (F12) and run:

```javascript
fetch('https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-printers/stats', {
  method: 'OPTIONS',
  headers: {
    'Origin': 'http://localhost:5173',
    'Access-Control-Request-Method': 'GET',
    'Access-Control-Request-Headers': 'authorization, content-type'
  }
})
.then(response => {
  console.log('Status:', response.status);
  console.log('Headers:', [...response.headers.entries()]);
  return response;
})
.catch(error => console.error('Error:', error));
```

**Expected Result:**
- Status: `204`
- Headers should include:
  - `Access-Control-Allow-Origin: http://localhost:5173`
  - `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS`
  - `Access-Control-Allow-Headers: authorization, x-client-info, apikey, content-type`

---

## 🐛 **Common Issues:**

### **Issue 1: Browser Cache**
**Symptom:** Still seeing CORS errors after deployment  
**Fix:** Clear browser cache (see above)

### **Issue 2: Multiple Browser Tabs**
**Symptom:** Old tab still shows errors  
**Fix:** Close all tabs, reopen fresh tab

### **Issue 3: Service Worker Cache**
**Symptom:** Errors persist even after cache clear  
**Fix:**
1. Open DevTools (F12)
2. Go to "Application" tab
3. Click "Service Workers"
4. Click "Unregister"
5. Refresh page

### **Issue 4: Dev Server Restart**
**Symptom:** WebSocket errors (not critical)  
**Fix:** Restart dev server:
```bash
# Stop server (Ctrl+C)
npm run dev
```

---

## ✅ **Verification Checklist:**

- [ ] Edge Function deployed successfully
- [ ] Browser cache cleared
- [ ] Hard refresh performed (Ctrl+Shift+R)
- [ ] Tried in Incognito/Private mode
- [ ] Checked Edge Function logs for OPTIONS requests
- [ ] Tested OPTIONS request manually (see above)

---

## 📊 **Expected Behavior After Fix:**

1. **No CORS errors in console**
2. **API calls succeed:**
   - `/portal-printers/stats` → Returns stats
   - `/portal-printers/jobs` → Returns jobs
   - `/portal-printers/jobs/my-jobs` → Returns accepted jobs

3. **Printer dashboard loads successfully**

---

## 🚀 **If Still Not Working:**

1. **Check Deployment Status:**
   ```bash
   supabase functions list
   ```
   Verify `portal-printers` shows version 24 or higher

2. **Check Function Logs:**
   ```bash
   supabase functions logs portal-printers --tail
   ```
   Look for OPTIONS requests and any errors

3. **Test with curl:**
   ```bash
   curl -X OPTIONS \
     -H "Origin: http://localhost:5173" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: authorization,content-type" \
     -v \
     https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-printers/stats
   ```
   
   Should return `204 No Content` with CORS headers

4. **Contact Support:**
   If still not working, check:
   - Edge Function code is correct
   - Deployment completed successfully
   - No network/proxy issues

---

## ✅ **Summary**

**Most likely issue:** Browser cache  
**Most likely fix:** Clear cache + Hard refresh (Ctrl+Shift+R)

**The Edge Function is deployed correctly** - it's likely a browser cache issue.

---

**Try clearing cache first, then test again!** 🚀

