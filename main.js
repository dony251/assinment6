const mysql2 = require("mysql2")
const express =require("express")
const app = express()
const port = 3000 
const db = mysql2.createConnection({
    host:'127.0.0.1',
    port:3306,
    user:'root',
    password:'',
    database: 'retail_store'

})

 app.use(express.json())


db.connect((error) => {
    if (error) {
        console.log("Fail to connect on DB🍗")
    }else {
        console.log("DB connected success 🥗")
    }
})

//======================================================
app.post("/setup/create-tables", (req, res) => {
  const suppliersTable = `
    CREATE TABLE IF NOT EXISTS Suppliers (
      SupplierID INT AUTO_INCREMENT PRIMARY KEY,
      SupplierName VARCHAR(100),
      ContactNumber VARCHAR(20)
    );
  `;

  const productsTable = `
    CREATE TABLE IF NOT EXISTS Products (
      ProductID INT AUTO_INCREMENT PRIMARY KEY,
      ProductName VARCHAR(100),
      Price DECIMAL(10,2),
      StockQuantity INT,
      SupplierID INT,
      FOREIGN KEY (SupplierID) REFERENCES Suppliers(SupplierID)
    );
  `;

  const salesTable = `
    CREATE TABLE IF NOT EXISTS Sales (
      SaleID INT AUTO_INCREMENT PRIMARY KEY,
      ProductID INT,
      QuantitySold INT,
      SaleDate DATE,
      FOREIGN KEY (ProductID) REFERENCES Products(ProductID)
    );
  `;

  db.query(suppliersTable, (err) => {
    if (err) return res.status(500).json(err);

    db.query(productsTable, (err) => {
      if (err) return res.status(500).json(err);

      db.query(salesTable, (err) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Tables created successfully" });
      });
    });
  });
});

//=====================================================
app.post("/products/add-category", (req, res) => {
  const sql = `ALTER TABLE Products ADD Category VARCHAR(50)`;

  db.query(sql, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Category column added" });
  });
});

//=====================================================
app.post("/products/remove-category", (req, res) => {
  const sql = `ALTER TABLE Products DROP COLUMN Category`;

  db.query(sql, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Category column removed" });
  });
});

//=====================================================
app.post("/suppliers/update-contact", (req, res) => {
  const sql = `
    ALTER TABLE Suppliers
    MODIFY ContactNumber VARCHAR(15)
  `;

  db.query(sql, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "ContactNumber updated" });
  });
});

//===============================================
app.post("/products/not-null-name", (req, res) => {
  const sql = `
    ALTER TABLE Products
    MODIFY ProductName VARCHAR(100) NOT NULL
  `;

  db.query(sql, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "ProductName set to NOT NULL" });
  });
});

//===================odd==================================
app.post("/suppliers/add", (req, res) => {
  const sql = `
    INSERT INTO Suppliers (SupplierName, ContactNumber)
    VALUES ('FreshFoods', '01001234567')
  `;

  db.query(sql, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Supplier added" });
  });
});

app.post("/products/add-default", (req, res) => {
  const getSupplier = `
    SELECT SupplierID FROM Suppliers WHERE SupplierName = 'FreshFoods'
  `;

  db.query(getSupplier, (err, result) => {
    if (err) return res.status(500).json(err);

    const supplierId = result[0].SupplierID;

    const sql = `
      INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID)
      VALUES
      ('Milk', 15.00, 50, ?),
      ('Bread', 10.00, 30, ?),
      ('Eggs', 20.00, 40, ?)
    `;

    db.query(sql, [supplierId, supplierId, supplierId], (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Products inserted" });
    });
  });
});



app.post("/sales/add-milk", (req, res) => {
  const getProduct = `
    SELECT ProductID FROM Products WHERE ProductName = 'Milk'
  `;

  db.query(getProduct, (err, result) => {
    if (err) return res.status(500).json(err);

    const productId = result[0].ProductID;

    const sql = `
      INSERT INTO Sales (ProductID, QuantitySold, SaleDate)
      VALUES (?, 2, '2025-05-20')
    `;

    db.query(sql, [productId], (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Sale added successfully" });
    });
  });
});


//=============update===================
app.put("/products/update-price", (req, res, next) => {
  const { productName, price } = req.body;

  if (!productName || price === undefined) {
    return res.status(400).json({ error: "productName and price are required" });
  }

  const sql = "UPDATE Products SET Price = ? WHERE ProductName = ?";

  db.query(sql, [price, productName], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (result.affectedRows === 0) {
      // ما فيش منتج بنفس الاسم
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ message: "Price updated successfully" });
  });
});

//============== delete===================
app.delete("/products/delete", (req, res, next) => {
  const { productName } = req.body;

  if (!productName) {
    return res.status(400).json({ error: "productName is required" });
  }

  const sql = "DELETE FROM Products WHERE ProductName = ?";

  db.query(sql, [productName], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.status(200).json({ message: "Product deleted successfully" });
  });
});

//========================SELECT=========================================
//Retrieve the total quantity sold for each product.
app.get("/products/total-sold", (req, res) => {
  const sql = `
    SELECT p.ProductName, SUM(s.QuantitySold) AS TotalSold
    FROM Products p
    LEFT JOIN Sales s ON p.ProductID = s.ProductID
    GROUP BY p.ProductName
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

 //Get the product with the highest stock. 
app.get("/products/highest-stock", (req, res) => {
  const sql = `SELECT * FROM Products ORDER BY StockQuantity DESC LIMIT 1`;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(result[0]);
  });
});

// Find suppliers with names starting with 'F'.
app.get("/suppliers/starts-with-f", (req, res) => {
  const sql = `SELECT * FROM Suppliers WHERE SupplierName LIKE 'F%'`;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

//- Show all products that have never been sold. 
app.get("/products/never-sold", (req, res) => {
  const sql = `
    SELECT p.*
    FROM Products p
    LEFT JOIN Sales s ON p.ProductID = s.ProductID
    WHERE s.SaleID IS NULL
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Get all sales along with product name and sale date.

app.get("/sales/with-product", (req, res) => {
  const sql = `
    SELECT s.SaleID, p.ProductName, s.QuantitySold, s.SaleDate
    FROM Sales s
    JOIN Products p ON s.ProductID = p.ProductID
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

//- Create a user “store_manager” and give them SELECT, INSERT, and UPDATE permissions on all tables. 
app.post("/users/create-store-manager", (req, res) => {
  const { password } = req.body;
  if (!password) return res.status(400).json({ error: "Password is required" });

  const sqlCreateUser = `CREATE USER 'store_manager'@'localhost' IDENTIFIED BY ?`;
  const sqlGrant = `GRANT SELECT, INSERT, UPDATE ON retail_store.* TO 'store_manager'@'localhost'`;
  const sqlFlush = `FLUSH PRIVILEGES`;

  db.query(sqlCreateUser, [password], (err) => {
    if (err) return res.status(500).json({ error: err.message });

    db.query(sqlGrant, (err) => {
      if (err) return res.status(500).json({ error: err.message });

      db.query(sqlFlush, (err) => {
        if (err) return res.status(500).json({ error: err.message });

        res.json({ message: "User store_manager created with SELECT, INSERT, UPDATE permissions." });
      });
    });
  });
});
//Revoke UPDATE permission from “store_manager
app.post("/users/revoke-update", (req, res) => {
  const sqlRevoke = `REVOKE UPDATE ON retail_store.* FROM 'store_manager'@'localhost'`;
  const sqlFlush = `FLUSH PRIVILEGES`;

  db.query(sqlRevoke, (err) => {
    if (err) return res.status(500).json({ error: err.message });

    db.query(sqlFlush, (err) => {
      if (err) return res.status(500).json({ error: err.message });

      res.json({ message: "UPDATE permission revoked from store_manager." });
    });
  });
});

//Grant DELETE permission to “store_manager” only on Sales table
app.post("/users/grant-delete-sales", (req, res) => {
  const sqlGrantDelete = `GRANT DELETE ON retail_store.Sales TO 'store_manager'@'localhost'`;
  const sqlFlush = `FLUSH PRIVILEGES`;

  db.query(sqlGrantDelete, (err) => {
    if (err) return res.status(500).json({ error: err.message });

    db.query(sqlFlush, (err) => {
      if (err) return res.status(500).json({ error: err.message });

      res.json({ message: "DELETE permission granted to store_manager on Sales table." });
    });
  });
});


//ليه في الأمثلة استخدمت db.query()؟

// لأنها أبسط وأسهل في الاستخدام خاصة لو بتنفذ استعلام واحد مش متكرر كتير.

// معظم الأمثلة  والمشاريع الصغيرة بتستخدم query بشكل واسع.

// الفرق بين db.query() و db.execute() في مكتبة mysql2:

// db.query():

// تستخدم لأي استعلام SQL.

// بتقبل استعلامات ديناميكية.

// مش دايمًا بتحضّر الاستعلام (prepared statement)، يعني ممكن تعرضك لـ SQL Injection لو مش حذرة.

// بتقدر تستخدمها مع استعلامات معقدة أو تحكم أكبر.

// db.execute():

// بتستخدم للاستعلامات اللي فيها متغيرات (prepared statements).

// بتحضّر الاستعلام مسبقًا، وبالتالي أكثر أمانًا.

// بتحسن الأداء في حالة تكرار نفس الاستعلام مع متغيرات مختلفة.

// أفضل للاستعلامات اللي فيها باراميترات متغيرة


app.listen(port, () => console.log(`Example app listening on port ${port}🍟!`))
