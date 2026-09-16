import { useState } from 'react';

const productosFalsos = [
  { id: 1, nombre: "Laptop", precio: 2500, disponibleLocal: true },
  { id: 2, nombre: "Mouse inalámbrico", precio: 45, disponibleLocal: true },
  { id: 3, nombre: "Teclado mecánico", precio: 180, disponibleLocal: false },
  { id: 4, nombre: "Monitor 24''", precio: 600, disponibleLocal: true },
];

function App() {
  const [productos] = useState(productosFalsos);

  return (
      <div>
        <h1>Mi Catálogo</h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
          {productos.map((producto) => (
              <div key={producto.id} style={{ border: '1px solid #ccc', padding: '16px', width: '200px' }}>
                <h3>{producto.nombre}</h3>
                <p>S/ {producto.precio}</p>
                <p>{producto.disponibleLocal ? "✅ Disponible local" : "🚫 Solo en línea"}</p>
              </div>
          ))}
        </div>
      </div>
  );
}

export default App;