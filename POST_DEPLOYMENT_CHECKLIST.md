# Post-Deployment Checklist 🎉

Your portal is live! Here's what to do next:

## ✅ Step 1: Verify Site is Accessible

1. **Visit your Render URL**
   - Should be something like: `https://your-portal.onrender.com`
   - You should see the role selection page

2. **Check for Errors**
   - Open browser console (F12)
   - Look for any red errors
   - Check Network tab for failed requests

---

## ✅ Step 2: Test Authentication

### Test Creator Sign Up/Login

1. **Go to Creator Auth**
   - Click "I'm a Creator"
   - Try signing up with a new email
   - Check if Supabase creates the user
   - Try logging in

2. **Check Authentication**
   - After login, should redirect to `/creator/dashboard`
   - Should see creator profile and stats
   - Check browser console for errors

### Test Printer Sign Up/Login

1. **Go to Printer Auth**
   - Click "I'm a Printer"
   - Try signing up with a new email
   - Try logging in

2. **Check Authentication**
   - After login, should redirect to `/printer/dashboard`
   - Should see printer stats and jobs
   - Check browser console for errors

---

## ✅ Step 3: Verify Backend Connection

### Check API Calls

1. **Open Browser DevTools** (F12)
2. **Go to Network Tab**
3. **Try these actions:**
   - Login as creator → Check for API calls to `/api/creators/me`
   - View dashboard → Check for `/api/creators/stats` and `/api/creators/packs`
   - Login as printer → Check for `/api/printer/stats` and `/api/printer/jobs`

### Common Issues

**If you see CORS errors:**
- Backend needs to allow your portal URL
- Add portal URL to backend's `CORS_ORIGIN` environment variable

**If you see 401 Unauthorized:**
- Supabase token might not be working
- Check if backend validates Supabase tokens correctly

**If you see 404 Not Found:**
- API endpoint might be wrong
- Check `VITE_API_BASE_URL` in Render environment variables

---

## ✅ Step 4: Update Backend CORS

### If you see CORS errors:

1. **Go to your Backend Render service**
2. **Add/Update Environment Variable:**
   ```
   CORS_ORIGIN=https://your-main-app.onrender.com,https://your-portal.onrender.com
   ```
3. **Restart backend service**

### Backend CORS Configuration

Your backend should allow requests from:
- Main app URL
- Portal URL
- Localhost (for development)

Example:
```javascript
// In your backend
const corsOptions = {
  origin: [
    'https://your-main-app.onrender.com',
    'https://your-portal.onrender.com',
    'http://localhost:3000',
    'http://localhost:5173',
  ],
  credentials: true,
};
```

---

## ✅ Step 5: Test Core Features

### Creator Features

1. **Create a Pack**
   - Go to Creator Dashboard
   - Click "Create New Pack"
   - Fill in details
   - Submit
   - ✅ Should create pack in backend

2. **Add Template**
   - Go to a pack
   - Click "Add New Template"
   - Upload image
   - Fill in prompt details
   - Submit
   - ✅ Should upload to backend and Supabase Storage

3. **View Stats**
   - Check dashboard stats
   - ✅ Should show correct numbers from backend

### Printer Features

1. **View Jobs**
   - Go to Printer Dashboard
   - ✅ Should see available print jobs from backend

2. **Accept Job**
   - Click "Accept Job" on a job
   - ✅ Should update job status in backend

3. **Update Settings**
   - Go to Settings
   - Update cities served, prices, etc.
   - Save
   - ✅ Should update in backend

---

## ✅ Step 6: Verify Data Flow

### Test the Complete Flow

1. **Creator uploads template** (in portal)
   - ✅ Template saved to backend
   - ✅ Image uploaded to Supabase Storage

2. **Template appears in main app**
   - ✅ Check your main app
   - ✅ Template should be visible to users

3. **User triggers print job** (in main app)
   - ✅ Job created in backend

4. **Printer sees job** (in portal)
   - ✅ Job appears in printer dashboard
   - ✅ Printer can accept/reject

5. **Job status updates** (in main app)
   - ✅ Status should reflect printer's action

---

## ✅ Step 7: Set Up Custom Domain (Optional)

### If you want a custom domain:

1. **In Render Dashboard:**
   - Go to your Static Site
   - Click "Settings"
   - Scroll to "Custom Domains"
   - Add your domain

2. **Update DNS:**
   - Add CNAME record pointing to Render
   - Wait for DNS propagation

3. **Update Environment Variables:**
   - Update `CORS_ORIGIN` in backend to include new domain

---

## ✅ Step 8: Monitor & Debug

### Set Up Monitoring

1. **Check Render Logs**
   - Go to Render dashboard
   - Click on your service
   - View "Logs" tab
   - Watch for errors

2. **Check Browser Console**
   - Open DevTools (F12)
   - Monitor for errors
   - Check Network tab for failed requests

3. **Test on Different Devices**
   - Test on mobile
   - Test on different browsers
   - Test on different screen sizes

---

## 🐛 Common Issues & Fixes

### Issue 1: "Authentication required" errors

**Fix:**
- Check Supabase credentials in Render environment variables
- Verify backend validates Supabase tokens
- Check browser console for specific error

### Issue 2: API calls failing

**Fix:**
- Verify `VITE_API_BASE_URL` is correct
- Check backend is running
- Verify CORS is configured
- Check Network tab for specific error code

### Issue 3: Images not uploading

**Fix:**
- Check Supabase Storage bucket exists
- Verify Supabase credentials
- Check backend handles file uploads correctly

### Issue 4: Data not syncing between apps

**Fix:**
- Verify both apps use same backend URL
- Check backend database is shared
- Verify API endpoints are correct

---

## 📊 Success Criteria

Your deployment is successful when:

- ✅ Portal loads without errors
- ✅ Users can sign up and login
- ✅ Creators can create packs and upload templates
- ✅ Templates appear in main app
- ✅ Printers can see and accept jobs
- ✅ Jobs update in main app after printer action
- ✅ No console errors
- ✅ All API calls succeed

---

## 🎯 Next Steps

1. **Test everything** using the checklist above
2. **Fix any issues** you find
3. **Share portal URL** with creators and printers
4. **Monitor usage** and performance
5. **Gather feedback** and improve

---

## 📝 Quick Reference

### Portal URLs
- **Portal**: `https://your-portal.onrender.com`
- **Main App**: `https://your-main-app.onrender.com`
- **Backend**: `https://your-backend.onrender.com`

### Environment Variables (in Render)
```
VITE_API_BASE_URL=https://your-backend.onrender.com
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Backend CORS (in Backend Render)
```
CORS_ORIGIN=https://your-main-app.onrender.com,https://your-portal.onrender.com
```

---

**Congratulations! 🎉 Your portal is live!**

Test everything and let me know if you encounter any issues!

