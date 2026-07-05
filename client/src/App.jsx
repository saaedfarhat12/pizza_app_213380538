import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:3001/api";

function App() {
  const [menu, setMenu] = useState({ pizzas: [], sizes: [], toppings: [] });
  const [selectedPizza, setSelectedPizza] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedToppings, setSelectedToppings] = useState([]);
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [employeeOrders, setEmployeeOrders] = useState([]);
  const [deliveryOrders, setDeliveryOrders] = useState([]);
  const [trackingId, setTrackingId] = useState("");
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [trackMessage, setTrackMessage] = useState("");
  const [deliveredOrders, setDeliveredOrders] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    loadMenu();
    loadOrders();
  }, []);

  async function loadMenu() {
    try {
      const response = await fetch(`${API}/menu`);
      const data = await response.json();
      setMenu(data);
      if (data.pizzas?.length > 0) setSelectedPizza(data.pizzas[0].id);
      if (data.sizes?.length > 0) setSelectedSize(data.sizes[0].id);
    } catch {
      setError("Could not load menu");
    }
  }

  async function loadOrders() {
    try {
      const newResponse = await fetch(`${API}/orders?status=new`);
      const preparingResponse = await fetch(`${API}/orders?status=preparing`);
      const readyResponse = await fetch(`${API}/orders?status=ready`);
      const deliveredResponse = await fetch(`${API}/orders?status=delivered`);

      const newOrders = await newResponse.json();
      const preparingOrders = await preparingResponse.json();
      const readyOrders = await readyResponse.json();
      const delivered = await deliveredResponse.json();

      setEmployeeOrders([
        ...(Array.isArray(newOrders) ? newOrders : []),
        ...(Array.isArray(preparingOrders) ? preparingOrders : []),
      ]);
      setDeliveryOrders(Array.isArray(readyOrders) ? readyOrders : []);
      setDeliveredOrders(Array.isArray(delivered) ? delivered : []);
    } catch {
      setError("Could not load orders");
    }
  }

  function toggleTopping(id) {
    setSelectedToppings((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 3) {
        alert("Maximum 3 toppings per pizza");
        return current;
      }
      return [...current, id];
    });
  }

  function addPizzaToCart() {
    if (!selectedPizza || !selectedSize) {
      alert("Please choose pizza and size");
      return;
    }

    const pizza = menu.pizzas.find((item) => item.id === selectedPizza);
    const size = menu.sizes.find((item) => item.id === selectedSize);
    const toppings = menu.toppings.filter((item) => selectedToppings.includes(item.id));
    const estimatedPrice = Number(pizza.price) + Number(size.price) + toppings.reduce((sum, topping) => sum + Number(topping.price), 0);

    setCart((current) => [...current, {
      pizzaId: pizza.id,
      sizeId: size.id,
      toppingIds: [...selectedToppings],
      pizzaName: pizza.name,
      sizeName: size.name,
      toppingNames: toppings.map((item) => item.name),
      estimatedPrice,
    }]);
    setSelectedToppings([]);
  }

  const estimatedTotal = cart.reduce((sum, item) => sum + item.estimatedPrice, 0);

  async function checkout() {
    setError("");
    if (!customerName.trim()) { alert("Please enter customer name"); return; }
    if (!/^[A-Za-z\s]+$/.test(customerName.trim())) { alert("Customer name must contain letters only"); return; }
    if (!phone.trim()) { alert("Please enter phone number"); return; }
    if (!/^\d+$/.test(phone.trim())) { alert("Phone number must contain numbers only"); return; }
    if (!deliveryAddress.trim()) { alert("Please enter delivery address"); return; }
    if (cart.length === 0) { alert("Cart is empty"); return; }

    const orderData = {
      customerName,
      phone,
      deliveryAddress,
      pizzas: cart.map((item) => ({ pizzaId: item.pizzaId, sizeId: item.sizeId, toppingIds: item.toppingIds })),
    };

    try {
      const response = await fetch(`${API}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || data.error || "Order failed");
        return;
      }
      setConfirmation(data);
      setCart([]);
      setCustomerName("");
      setPhone("");
      setDeliveryAddress("");
      setTrackingId("");
      setTrackedOrder(null);
      setTrackMessage("");
      await loadOrders();
    } catch {
      setError("Could not create order");
    }
  }

  function resetOrderDisplay() {
    setTrackingId("");
    setTrackedOrder(null);
    setTrackMessage("");
    setConfirmation(null);
  }

  async function updateStatus(id, status) {
    setError("");
    try {
      const response = await fetch(`${API}/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || data.error || "Status update failed");
        return;
      }
      resetOrderDisplay();
      await loadOrders();
    } catch {
      setError("Could not update order status");
    }
  }

  async function trackOrder() {
    setError("");
    setTrackedOrder(null);
    setTrackMessage("");
    if (!trackingId.trim()) {
      setTrackMessage("Please enter an order ID");
      return;
    }
    try {
      const response = await fetch(`${API}/orders/${trackingId.trim()}`);
      const data = await response.json();
      if (!response.ok) {
        setTrackMessage(data.message || "Order not found");
        return;
      }
      setTrackedOrder(data);
    } catch {
      setTrackMessage("Could not get order");
    }
  }

  return (
    <main className="app">
      <h1>Pizza Ordering System</h1>
      {error && <section className="panel"><p>{error}</p></section>}

      <section className="panel" data-testid="menu-list">
        <h2>Menu</h2>
        <h3>Choose Pizza</h3>
        {menu.pizzas.map((pizza) => (
          <label key={pizza.id}><input type="radio" name="pizza" value={pizza.id} checked={selectedPizza === pizza.id} onChange={(e) => setSelectedPizza(e.target.value)} />{pizza.name} - ₪{pizza.price}</label>
        ))}
        <h3>Choose Size</h3>
        {menu.sizes.map((size) => (
          <label key={size.id}><input type="radio" name="size" value={size.id} checked={selectedSize === size.id} onChange={(e) => setSelectedSize(e.target.value)} />{size.name} (+₪{size.price})</label>
        ))}
        <h3>Choose Toppings</h3>
        {menu.toppings.map((topping) => (
          <label key={topping.id}><input type="checkbox" checked={selectedToppings.includes(topping.id)} onChange={() => toggleTopping(topping.id)} />{topping.name} (+₪{topping.price})</label>
        ))}
        <br />
        <button onClick={addPizzaToCart}>Add Pizza to Cart</button>
      </section>

      <section className="panel" data-testid="cart">
        <h2>Cart</h2>
        {cart.length === 0 && <p>Your cart is empty</p>}
        {cart.map((item, index) => (
          <div key={index}>
            <h3>{item.pizzaName}</h3>
            <p>Size: {item.sizeName}</p>
            <p>Toppings: {item.toppingNames.length > 0 ? item.toppingNames.join(", ") : "None"}</p>
            <p>Estimated price: ₪{item.estimatedPrice}</p>
            <hr />
          </div>
        ))}
      </section>

      <section className="panel" data-testid="order-summary-panel">
        <h2>Order Summary</h2>
        <p>Number of pizzas: {cart.length}</p>
        <h3>Estimated Total: ₪{estimatedTotal}</h3>
        <h3>Customer Details</h3>
        <input type="text" placeholder="Customer Name" value={customerName} onChange={(e) => setCustomerName(e.target.value.replace(/[^A-Za-z\s]/g, ""))} />
        <input type="text" inputMode="numeric" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
        <input type="text" placeholder="Delivery Address" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} />
        <br />
        <button data-testid="checkout-button" disabled={cart.length === 0} onClick={checkout}>Checkout</button>
      </section>

      {confirmation && (
        <section className="panel" data-testid="order-confirmation">
          <h2>Order Confirmation</h2>
          <p>Order ID: {confirmation.id || confirmation.orderId}</p>
          <p>Status: {confirmation.status}</p>
          <p>Total: ₪{confirmation.totalPrice ?? confirmation.total ?? ""}</p>
        </section>
      )}

      <section className="panel">
        <h2>Track Order</h2>
        <input type="text" placeholder="Enter Order ID" value={trackingId} onChange={(e) => setTrackingId(e.target.value)} />
        <button onClick={trackOrder}>Check Status</button>
        {trackMessage && <p className="error">{trackMessage}</p>}
        {trackedOrder && <div><h3>Order #{trackedOrder.id}</h3><p>Status: {trackedOrder.status}</p><p>Total: ₪{trackedOrder.totalPrice ?? trackedOrder.total}</p></div>}
      </section>

      <section className="panel" data-testid="employee-orders">
        <h2>Employee Orders</h2>
        {employeeOrders.length === 0 && <p>No active employee orders</p>}
        {employeeOrders.map((order) => (
          <div key={order.id}>
            <h3>Order #{order.id}</h3>
            <p>Customer: {order.customerName}</p>
            <p>Status: {order.status}</p>
            <p>Total: ₪{order.totalPrice ?? order.total}</p>
            <p>Items: {order.pizzas?.length || 0}</p>
            {order.status === "new" && <button onClick={() => updateStatus(order.id, "preparing")}>Start Preparing</button>}
            {order.status === "preparing" && <button onClick={() => updateStatus(order.id, "ready")}>Mark Ready</button>}
            <hr />
          </div>
        ))}
      </section>

      <section className="panel" data-testid="delivery-orders">
        <h2>Delivery Orders</h2>
        {deliveryOrders.length === 0 && <p>No delivery orders yet</p>}
        {deliveryOrders.map((order) => (
          <div key={order.id}>
            <h3>Order #{order.id}</h3>
            <p>Customer: {order.customerName}</p>
            <p>Phone: {order.phone}</p>
            <p>Address: {order.deliveryAddress}</p>
            <p>Status: {order.status}</p>
            <p>Total: ₪{order.totalPrice ?? order.total}</p>
            <button onClick={() => updateStatus(order.id, "delivered")}>Mark Delivered</button>
            <hr />
          </div>
        ))}

        <h3>Delivered Orders</h3>
        {deliveredOrders.length === 0 && <p>No delivered orders yet</p>}
        {deliveredOrders.map((order) => (
          <div key={order.id}>
            <h3>Order #{order.id}</h3>
            <p>Customer: {order.customerName}</p>
            <p>Phone: {order.phone}</p>
            <p>Address: {order.deliveryAddress}</p>
            <p>Status: {order.status}</p>
            <p>Total: ₪{order.totalPrice ?? order.total}</p>
            <hr />
          </div>
        ))}
      </section>
    </main>
  );
}

export default App;