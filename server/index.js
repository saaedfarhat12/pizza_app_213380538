const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const menu = {
  pizzas: [
    { id: "margherita", name: "Margherita", price: 35 },
    { id: "vegetarian", name: "Vegetarian", price: 39 },
    { id: "pepperoni", name: "Pepperoni", price: 42 },
  ],
  sizes: [
    { id: "small", name: "Small", price: 0 },
    { id: "medium", name: "Medium", price: 8 },
    { id: "large", name: "Large", price: 15 },
  ],
  toppings: [
    { id: "olives", name: "Olives", price: 4 },
    { id: "mushrooms", name: "Mushrooms", price: 4 },
    { id: "corn", name: "Corn", price: 4 },
    { id: "onion", name: "Onion", price: 4.5 },
    { id: "extra_cheese", name: "Extra Cheese", price: 3.5 },
  ],
};

const orders = [];

function findPizza(id) {
  return menu.pizzas.find((item) => item.id === id);
}

function findSize(id) {
  return menu.sizes.find((item) => item.id === id);
}

function findTopping(id) {
  return menu.toppings.find((item) => item.id === id);
}

function calculatePrice(pizzas) {
  let total = 0;

  for (const item of pizzas) {
    const pizza = findPizza(item.pizzaId);
    const size = findSize(item.sizeId);

    total += pizza.price;
    total += size.price;

    for (const toppingId of item.toppingIds || []) {
      const topping = findTopping(toppingId);
      total += topping.price;
    }
  }

  return total;
}

function validateOrder(body) {
  if (!body.customerName || !body.phone || !body.deliveryAddress) {
    return "Missing customer name, phone or delivery address";
  }

  if (!Array.isArray(body.pizzas) || body.pizzas.length === 0) {
    return "Order must contain at least one pizza";
  }

  for (const pizza of body.pizzas) {
    if (!findPizza(pizza.pizzaId)) {
      return "Invalid pizza id";
    }

    if (!findSize(pizza.sizeId)) {
      return "Invalid size id";
    }

    if (!Array.isArray(pizza.toppingIds)) {
      pizza.toppingIds = [];
    }

    if (pizza.toppingIds.length > 3) {
      return "Maximum 3 toppings per pizza";
    }

    const uniqueToppings = new Set(pizza.toppingIds);

    if (uniqueToppings.size !== pizza.toppingIds.length) {
      return "The same topping cannot be selected twice for the same pizza";
    }

    for (const toppingId of pizza.toppingIds) {
      if (!findTopping(toppingId)) {
        return "Invalid topping id";
      }
    }
  }

  return null;
}

function isValidStatusMove(currentStatus, nextStatus) {
  const moves = {
    new: "preparing",
    preparing: "ready",
    ready: "delivered",
  };

  return moves[currentStatus] === nextStatus;
}

app.get("/api/menu", (req, res) => {
  res.json(menu);
});

app.post("/api/orders", (req, res) => {
  const error = validateOrder(req.body);

  if (error) {
    return res.status(400).json({ message: error });
  }

  const order = {
    id: String(Date.now()),
    customerName: req.body.customerName,
    phone: req.body.phone,
    deliveryAddress: req.body.deliveryAddress,
    pizzas: req.body.pizzas,
    totalPrice: calculatePrice(req.body.pizzas),
    status: "new",
    paymentStatus: "paid",
    createdAt: new Date().toISOString(),
  };

  orders.push(order);

  res.status(201).json(order);
});

app.get("/api/orders", (req, res) => {
  const status = req.query.status;

  if (!status) {
    return res.json(orders);
  }

  const filtered = orders.filter((order) => order.status === status);

  res.json(filtered);
});

app.get("/api/orders/:id", (req, res) => {
  const order = orders.find((item) => item.id === req.params.id);

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  res.json(order);
});

app.patch("/api/orders/:id/status", (req, res) => {
  const order = orders.find((item) => item.id === req.params.id);

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  const nextStatus = req.body.status;

  if (!["new", "preparing", "ready", "delivered"].includes(nextStatus)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  if (!isValidStatusMove(order.status, nextStatus)) {
    return res.status(409).json({ message: "Invalid status move" });
  }

  order.status = nextStatus;

  res.json(order);
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});