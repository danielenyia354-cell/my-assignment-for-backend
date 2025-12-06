const http = require('http');
const url = require('url');

const JSONPLACEHOLDER_API = 'http://jsonplaceholder.typicode.com';
const PORT = 3000;

/**
 * Utility function to send the HTTP response.
 * @param {http.ServerResponse} res - The response object.
 * @param {number} statusCode - The HTTP status code.
 * @param {string} contentType - The Content-Type header value.
 * @param {*} data - The response body (string or object for JSON).
 */
function sendResponse(res, statusCode, contentType, data) {
    res.writeHead(statusCode, { 'Content-Type': contentType });
    // Convert object to JSON string with indentation, otherwise use the data as-is.
    const responseBody = contentType.includes('json') ? JSON.stringify(data, null, 2) : data;
    res.end(responseBody);
}

// --- Provided Helper Functions ---

/**
 * Fetches user data from JSONPlaceholder API
 * @param {string} userId - The user ID to fetch (1-10)
 * @param {function} callback - Callback function(error, data)
 */
function fetchUserData(userId, callback) {
    const apiUrl = `${JSONPLACEHOLDER_API}/users/${userId}`;
    http.get(apiUrl, (response) => {
        let data = '';
        response.on('data', (chunk) => {
            data += chunk;
        });
        response.on('end', () => {
            try {
                const userData = JSON.parse(data);
                
                // Handle case where JSONPlaceholder returns an empty object for a 404
                if (Object.keys(userData).length === 0) {
                    return callback(null, {});
                }

                const formattedData = {
                    id: userData.id,
                    name: userData.name,
                    username: userData.username,
                    email: userData.email,
                    city: userData.address?.city,
                    company: userData.company?.name
                };
                callback(null, formattedData);
            } catch (error) {
                callback(error, null);
            }
        });
    }).on('error', (error) => {
        callback(error, null);
    });
}

/**
 * Fetches post data from JSONPlaceholder API
 * @param {string} postId - The post ID to fetch (1-100)
 * @param {function} callback - Callback function(error, data)
 */
function fetchPostData(postId, callback) {
    const apiUrl = `${JSONPLACEHOLDER_API}/posts/${postId}`;
    http.get(apiUrl, (response) => {
        let data = '';
        response.on('data', (chunk) => {
            data += chunk;
        });
        response.on('end', () => {
            try {
                const postData = JSON.parse(data);
                
                // Handle case where JSONPlaceholder returns an empty object for a 404
                if (Object.keys(postData).length === 0) {
                    return callback(null, {});
                }
                
                const formattedData = {
                    id: postData.id,
                    userId: postData.userId,
                    title: postData.title,
                    body: postData.body
                };
                callback(null, formattedData);
            } catch (error) {
                callback(error, null);
            }
        });
    }).on('error', (error) => {
        callback(error, null);
    });
}

/**
 * Fetches todo data from JSONPlaceholder API
 * @param {string} todoId - The todo ID to fetch (1-200)
 * @param {function} callback - Callback function(error, data)
 */
function fetchTodoData(todoId, callback) {
    const apiUrl = `${JSONPLACEHOLDER_API}/todos/${todoId}`;
    http.get(apiUrl, (response) => {
        let data = '';
        response.on('data', (chunk) => {
            data += chunk;
        });
        response.on('end', () => {
            try {
                const todoData = JSON.parse(data);

                // Handle case where JSONPlaceholder returns an empty object for a 404
                if (Object.keys(todoData).length === 0) {
                    return callback(null, {});
                }

                const formattedData = {
                    id: todoData.id,
                    userId: todoData.userId,
                    title: todoData.title,
                    completed: todoData.completed
                };
                callback(null, formattedData);
            } catch (error) {
                callback(error, null);
            }
        });
    }).on('error', (error) => {
        callback(error, null);
    });
}

// --- Handler Functions ---

/**
 * Handles the GET / endpoint (Welcome Page).
 * @param {http.ServerResponse} res
 */
function handleWelcome(res) {
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>API Proxy Server</title>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
                body { font-family: sans-serif; line-height: 1.6; padding: 20px; max-width: 800px; margin: 0 auto; }
                code { background: #eee; padding: 2px 4px; border-radius: 3px; font-weight: bold; }
                h1 { color: #333; }
                h2 { border-bottom: 2px solid #ccc; padding-bottom: 5px; margin-top: 30px; }
            </style>
        </head>
        <body>
            <h1>GIDA Skillup Summer - API Proxy Server</h1>
            <p>This is the welcome page for the Multi-Resource API Proxy Server built with Node.js native <code>http</code> module.</p>
            <h2>Available Endpoints (All GET requests):</h2>
            <ul>
                <li><code>/users?id={userId}</code> - Get User by ID (e.g., <a href="/users?id=1">/users?id=1</a>)</li>
                <li><code>/posts?id={postId}</code> - Get Post by ID (e.g., <a href="/posts?id=5">/posts?id=5</a>)</li>
                <li><code>/todos?id={todoId}</code> - Get Todo by ID (e.g., <a href="/todos?id=10">/todos?id=10</a>)</li>
            </ul>
            <p>Please provide a valid, positive integer for the <code>id</code> parameter.</p>
        </body>
        </html>
    `;
    sendResponse(res, 200, 'text/html', html);
}

/**
 * Handles GET /users, /posts, and /todos endpoints.
 * @param {http.ServerResponse} res
 * @param {string} pathname
 * @param {object} query
 */
function handleResource(res, pathname, query) {
    const resourceName = pathname.substring(1); // 'users', 'posts', or 'todos'
    const id = query.id;

    // 400 Handler: Missing or invalid ID
    const validId = parseInt(id);
    if (!id || isNaN(validId) || validId <= 0) {
        return sendResponse(res, 400, 'application/json', {
            error: 'Bad Request',
            message: `Missing or invalid 'id' query parameter for ${pathname}.`,
            example: `http://localhost:${PORT}${pathname}?id=1`
        });
    }

    const fetchFn = {
        '/users': fetchUserData,
        '/posts': fetchPostData,
        '/todos': fetchTodoData
    }[pathname];

    // Call the appropriate helper function
    fetchFn(id, (error, data) => {
        if (error) {
            console.error(`API Error fetching ${resourceName} (ID: ${id}):`, error.message);
            // 500 Handler: Internal Server Error (e.g., network issue, JSON parse failure)
            return sendResponse(res, 500, 'application/json', {
                error: 'Internal Server Error',
                message: `Failed to fetch ${resourceName} data from external API.`
            });
        }

        // 404 Handler: Resource not found (JSONPlaceholder often returns {} for 404, which is handled in helpers)
        if (!data || Object.keys(data).length === 0) {
            return sendResponse(res, 404, 'application/json', {
                error: 'Not Found',
                message: `${resourceName} with ID ${id} not found.`
            });
        }

        // 200 Handler: Success
        sendResponse(res, 200, 'application/json', data);
    });
}

/**
 * Handles all other routes (404 Handler).
 * @param {http.ServerResponse} res
 */
function handleNotFound(res) {
    const message = {
        error: 'Not Found',
        message: 'The requested resource was not found.',
        availableEndpoints: [
            '/', 
            '/users?id={userId}', 
            '/posts?id={postId}', 
            '/todos?id={todoId}'
        ]
    };
    sendResponse(res, 404, 'application/json', message);
}

// --- Main Server Implementation ---

const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const { pathname, query } = parsedUrl;
    const method = req.method;

    // Reject non-GET requests as per assignment context
    if (method !== 'GET') {
        return sendResponse(res, 405, 'application/json', { 
            error: 'Method Not Allowed', 
            message: `${method} requests are not supported. Only GET is implemented for this proxy.` 
        });
    }

    switch (pathname) {
        case '/':
            handleWelcome(res);
            break;
        case '/users':
        case '/posts':
        case '/todos':
            handleResource(res, pathname, query);
            break;
        default:
            handleNotFound(res);
            break;
    }
});

// Start the server
server.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}/`);
    console.log(`🧪 Test with: http://localhost:${PORT}/users?id=1`);
});
