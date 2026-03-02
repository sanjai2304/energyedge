import http.server
import socketserver
import json
import uuid
import time
import os
import socket

PORT = 3000
ORDERS_FILE = 'orders.json'

def load_orders():
    if not os.path.exists(ORDERS_FILE):
        return []
    with open(ORDERS_FILE, 'r') as f:
        try:
            return json.load(f)
        except:
            return []

def save_orders(orders):
    with open(ORDERS_FILE, 'w') as f:
        json.dump(orders, f, indent=4)

orders = load_orders()

class OrderHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        if self.path == '/api/orders':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(orders).encode())
        else:
            # Fallback to serve static files
            super().do_GET()

    def do_POST(self):
        if self.path == '/api/orders':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            order_data = json.loads(post_data.decode())
            order_data['id'] = str(uuid.uuid4())
            order_data['timestamp'] = int(time.time() * 1000)
            order_data['status'] = 'Pending'
            global orders
            orders.append(order_data)
            save_orders(orders)
            
            self.send_response(201)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(order_data).encode())
        else:
            self.send_response(404)
            self.end_headers()

    def do_PUT(self):
        if self.path.startswith('/api/orders/'):
            order_id = self.path.split('/')[-1]
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            req_data = json.loads(post_data.decode())
            
            global orders
            for o in orders:
                if o['id'] == order_id:
                    if 'status' in req_data:
                        o['status'] = req_data['status']
            save_orders(orders)
            
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({"success": True}).encode())
        else:
            self.send_response(404)
            self.end_headers()
            
    def do_DELETE(self):
        if self.path.startswith('/api/orders/'):
            order_id = self.path.split('/')[-1]
            global orders
            orders = [o for o in orders if o['id'] != order_id]
            save_orders(orders)
            
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({"success": True}).encode())
        else:
            self.send_response(404)
            self.end_headers()

class QuietOrderHandler(OrderHandler):
    # Disable logging to avoid console spam from polling
    def log_message(self, format, *args):
        pass

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # doesn't even have to be reachable
        s.connect(('10.255.255.255', 1))
        IP = s.getsockname()[0]
    except Exception:
        IP = '127.0.0.1'
    finally:
        s.close()
    return IP

if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    local_ip = get_local_ip()
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), QuietOrderHandler) as httpd:
            print("="*60)
            print("⚡ ENERGY EDGE - LOCAL STALL SERVER ⚡")
            print("="*60)
            print(f"✅ Laptop (Admin) URL: http://localhost:{PORT}")
            print(f"📱 Phone (Customer) URL: http://{local_ip}:{PORT}")
            print("Local data mapped entirely to 'orders.json'")
            print("="*60)
            print("Server is running. Press Ctrl+C to stop.")
            httpd.serve_forever()
    except OSError as e:
        if e.errno == 98 or "address already in use" in str(e).lower():
            print(f"Port {PORT} is already in use. Please terminate existing servers and try again.")
        else:
            print(f"Error: {e}")
