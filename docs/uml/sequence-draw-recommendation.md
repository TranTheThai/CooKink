# Sequence Diagram Drawing Recommendations

This document categorizes all identified functions/flows into priority groups for drawing UML Sequence Diagrams, specifically optimized for a graduation thesis report.

## 1. Grouping and Priorities

### 🟢 Must Draw (Core & Complex Integrations)
These flows demonstrate fundamental system architecture, complex multi-step processes, third-party integrations, and real-time capabilities.

1. **User Registration**: Essential flow showing password hashing and database insertion.
2. **User Login**: Essential flow showing credential validation and JWT token generation.
3. **Create Recipe**: Complex domain logic involving multiple entities and file/media upload handling.
4. **Purchase Premium**: Demonstrates integration with an external payment gateway (PayOS) from the client side.
5. **Process Payment Webhook**: Demonstrates asynchronous server-to-server communication and background state updates.
6. **Chat with AI Assistant**: Highlights modern generative AI integration (external API call).
7. **Chat / Direct Message**: Showcases real-time data flow (WebSockets) which is highly valued in technical reports.

### 🟡 Should Draw (Important Business Features)
These are primary features of the application that involve database aggregations or important side-effects, but are structurally similar to others.

8. **View Recipe Detail**: A complex read operation that aggregates author data, comments, and triggers a side-effect (incrementing view count).
9. **View Feed & Search**: Demonstrates paginated data fetching and search filtering logic.
10. **Rate & Review Recipe**: Important interactive feature linking multiple entities (User, Recipe, Rating).
11. **Comment on Target**: Core social feature demonstrating hierarchical or relational data insertion.

### ⚪ Optional / Can Skip (Simple CRUD)
These flows are typically straightforward database operations (Insert/Update/Delete) without complex side-effects. Drawing them might be redundant.

12. **View/Edit Profile**: Standard CRUD.
13. **Create Post**: Simpler version of Create Recipe.
14. **Follow User**: Simple many-to-many relationship toggle.
15. **Save to Collection**: Simple pivot table insertion.
16. **Like/Unlike Post**: Simple toggle.
17. **Report Content**: Standard insert operation.
18. **View Admin Dashboard**: Standard read operation.

---

## 2. Explanation of Recommendations

For a high-quality graduation thesis, the goal is not to draw every single API endpoint, but to **showcase a variety of architectural patterns**. 
- **Registration/Login** shows standard security practices (Bcrypt, JWT).
- **Create Recipe** shows multipart form data handling and file uploads.
- **Purchase Premium + Webhook** is crucial because examiners always look for how payment edge-cases (user closing the browser, asynchronous confirmation) are handled via webhooks.
- **AI Chat** shows modern API integration.
- **Real-time Messaging** proves the ability to handle stateful socket connections.

---

## 3. Final Recommended Sequence Diagrams (Top 8)

If you need to select 7-10 diagrams for your thesis, the following **8 diagrams** are strongly recommended to provide the most comprehensive technical showcase of the CooKink system:

1. **User Registration** (Security & Auth)
2. **User Login** (Security & Auth)
3. **Create Recipe** (Core Domain + File Upload)
4. **View Recipe Detail** (Complex Read + Side Effects)
5. **Purchase Premium Subscription** (Payment Gateway Checkout)
6. **Process Payment Webhook** (Server-to-Server Async Flow)
7. **Chat with AI Assistant** (3rd Party API Integration)
8. **Real-time Chat Messaging** (WebSockets)
