# functions/ (Cloudflare এই নামেই খোঁজে, নাম বদলাবেন না)

এখানের প্রতিটি ফাইলের **নাম আর জায়গা** থেকেই Cloudflare ঠিক করে কোন ঠিকানায় (URL) কোন কোড চলবে।
ফাইলগুলোতে শুধু একটি লাইন আছে: আসল কোড `backend/` ফোল্ডারে।

| ঠিকানা                           | এই ফাইল                             | আসল কোড                         |
| -------------------------------- | ----------------------------------- | ------------------------------- |
| GET /api/content                 | api/content.js                      | backend/api/content.js          |
| POST /api/contact                | api/contact.js                      | backend/api/contact.js          |
| POST /api/enquiry                | api/enquiry.js                      | backend/api/enquiry.js          |
| POST /api/complaint              | api/complaint/index.js              | backend/api/complaint.js        |
| POST /api/complaint/status       | api/complaint/status.js             | backend/api/complaint-status.js |
| /api/admin/* (প্রবেশ যাচাই)       | api/admin/_middleware.js            | backend/admin/guard.js          |
| /api/admin/*                     | api/admin/[[path]].js               | backend/admin/router.js         |
| GET /media/*                     | media/[[key]].js                    | backend/api/media-file.js       |
| POST /api/chat/start, send, poll | api/chat/start.js, send.js, poll.js | backend/api/chat.js             |
