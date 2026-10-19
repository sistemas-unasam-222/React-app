import { createContext, useContext, useState } from 'react';

// Título de la página actual, mostrado en la barra superior (Topbar) en vez
// de un encabezado grande dentro de cada página: así el contenido empieza
// más arriba y se aprovecha mejor la pantalla.
// Cada página lo define con <PageHeader /> (ver CrudPage.jsx).
const TituloPaginaContext = createContext(null);

export function TituloPaginaProvider({ children }) {
  const [titulo, setTitulo] = useState(null);
  return (
    <TituloPaginaContext.Provider value={{ titulo, setTitulo }}>{children}</TituloPaginaContext.Provider>
  );
}

export function useTituloPagina() {
  return useContext(TituloPaginaContext);
}
