// TeLoCotizo · Bono 1: productos de ejemplo por rubro (sin precios: cada tienda pone los suyos)
'use strict';
window.RUBROS = [
  { id:'papeleria', nombre:'Papelería', emoji:'✏️', productos:[
    ['Cuaderno profesional 100 hojas','Cuadernos','📓'], ['Cuaderno forma francesa 100 hojas','Cuadernos','📓'],
    ['Cuaderno de dibujo','Cuadernos','📔'], ['Libreta pasta dura','Cuadernos','📒'],
    ['Lápiz de grafito','Escritura','✏️'], ['Bolígrafo azul','Escritura','🖊️'], ['Bolígrafo negro','Escritura','🖊️'],
    ['Bolígrafo rojo','Escritura','🖊️'], ['Marcatextos','Escritura','🖍️'], ['Marcadores de colores (12)','Escritura','🖍️'],
    ['Colores de madera (12)','Escritura','🖍️'], ['Crayones (12)','Escritura','🖍️'], ['Goma de borrar','Útiles','🧽'],
    ['Sacapuntas','Útiles','✏️'], ['Regla 30 cm','Útiles','📏'], ['Tijeras escolares','Útiles','✂️'],
    ['Pegamento en barra','Útiles','🧴'], ['Pegamento blanco','Útiles','🧴'], ['Juego de geometría','Útiles','📐'],
    ['Calculadora básica','Útiles','🧮'], ['Hojas blancas (paquete 500)','Papel','📄'], ['Cartulina','Papel','📄'],
    ['Papel lustre','Papel','📄'], ['Carpeta tamaño carta','Archivo','📁'], ['Carpeta de anillos','Archivo','📁'],
    ['Engrapadora','Oficina','📎'], ['Grapas (caja)','Oficina','📎'], ['Clips (caja)','Oficina','📎'],
    ['Cinta adhesiva','Oficina','🎞️'], ['Mochila escolar','Mochilas','🎒'], ['Estuche escolar','Mochilas','👝'],
    ['Copias (por hoja)','Servicios','🖨️'], ['Impresión a color (por hoja)','Servicios','🖨️'], ['Anillado / engargolado','Servicios','📚']
  ]},
  { id:'abarrotes', nombre:'Abarrotes', emoji:'🛒', productos:[
    ['Arroz 1 kg','Básicos','🍚'], ['Frijoles negros 1 kg','Básicos','🫘'], ['Frijoles rojos 1 kg','Básicos','🫘'],
    ['Azúcar 1 kg','Básicos','🧂'], ['Sal 1 kg','Básicos','🧂'], ['Harina de trigo 1 kg','Básicos','🌾'],
    ['Harina de maíz 1 kg','Básicos','🌽'], ['Aceite vegetal 1 L','Básicos','🫙'], ['Huevos (docena)','Básicos','🥚'],
    ['Pasta para sopa','Básicos','🍝'], ['Atún en lata','Enlatados','🥫'], ['Verduras en lata','Enlatados','🥫'],
    ['Frijoles en lata','Enlatados','🥫'], ['Leche entera 1 L','Lácteos','🥛'], ['Queso fresco (kilo)','Lácteos','🧀'],
    ['Crema de leche','Lácteos','🥛'], ['Pan de caja','Panadería','🍞'], ['Tortillas (paquete)','Panadería','🫓'],
    ['Café soluble','Bebidas','☕'], ['Refresco o gaseosa 600 ml','Bebidas','🥤'], ['Refresco o gaseosa 2 L','Bebidas','🥤'],
    ['Agua natural 1 L','Bebidas','💧'], ['Botellón de agua 20 L','Bebidas','💧'], ['Jugo 1 L','Bebidas','🧃'],
    ['Galletas','Botanas','🍪'], ['Papas fritas','Botanas','🥔'], ['Dulces surtidos','Botanas','🍬'],
    ['Papel higiénico (4 rollos)','Limpieza','🧻'], ['Detergente 1 kg','Limpieza','🧼'], ['Jabón de barra','Limpieza','🧼'],
    ['Cloro 1 L','Limpieza','🧴'], ['Lavaplatos','Limpieza','🧽']
  ]},
  { id:'belleza', nombre:'Cosmética y belleza', emoji:'💄', productos:[
    ['Labial','Maquillaje','💄'], ['Brillo labial','Maquillaje','💄'], ['Base de maquillaje','Maquillaje','🧴'],
    ['Corrector','Maquillaje','🧴'], ['Polvo compacto','Maquillaje','🪞'], ['Rubor','Maquillaje','🌸'],
    ['Paleta de sombras','Maquillaje','🎨'], ['Delineador de ojos','Maquillaje','✒️'], ['Máscara de pestañas','Maquillaje','👁️'],
    ['Juego de brochas','Accesorios','🖌️'], ['Esponja de maquillaje','Accesorios','🧽'], ['Pestañas postizas','Accesorios','👁️'],
    ['Esmalte de uñas','Uñas','💅'], ['Quitaesmalte','Uñas','💅'], ['Lima de uñas','Uñas','💅'],
    ['Crema hidratante','Cuidado de la piel','🧴'], ['Protector solar','Cuidado de la piel','☀️'], ['Agua micelar','Cuidado de la piel','💧'],
    ['Mascarilla facial','Cuidado de la piel','🧖'], ['Shampoo','Cabello','🧴'], ['Acondicionador','Cabello','🧴'],
    ['Tratamiento capilar','Cabello','🧴'], ['Tinte para cabello','Cabello','🎨'], ['Perfume','Fragancias','🌷'],
    ['Loción corporal','Fragancias','🧴'], ['Desodorante','Cuidado personal','🧴'], ['Kit de regalo','Combos','🎁']
  ]},
  { id:'ropa', nombre:'Ropa y calzado', emoji:'👟', productos:[
    ['Camiseta básica','Ropa','👕'], ['Blusa','Ropa','👚'], ['Camisa','Ropa','👔'], ['Pantalón de mezclilla','Ropa','👖'],
    ['Pantalón de vestir','Ropa','👖'], ['Short','Ropa','🩳'], ['Falda','Ropa','👗'], ['Vestido','Ropa','👗'],
    ['Sudadera','Ropa','🧥'], ['Chaqueta','Ropa','🧥'], ['Pantalón deportivo','Deportiva','🩳'], ['Leggings','Deportiva','🩱'],
    ['Pijama','Ropa','🛌'], ['Ropa interior (paquete)','Ropa','🩲'], ['Calcetines (paquete)','Ropa','🧦'],
    ['Uniforme escolar','Escolar','🎒'], ['Tenis','Calzado','👟'], ['Zapato escolar','Calzado','👞'],
    ['Zapato de vestir','Calzado','👞'], ['Sandalias','Calzado','🩴'], ['Botas','Calzado','👢'], ['Zapatillas','Calzado','👠'],
    ['Gorra','Accesorios','🧢'], ['Cinturón','Accesorios','🪢'], ['Bolsa de mano','Accesorios','👜'], ['Mochila','Accesorios','🎒']
  ]},
  { id:'reposteria', nombre:'Pastelería y repostería', emoji:'🎂', productos:[
    ['Pastel de chocolate (10 personas)','Pasteles','🎂'], ['Pastel de chocolate (20 personas)','Pasteles','🎂'],
    ['Pastel de tres leches (10 personas)','Pasteles','🍰'], ['Pastel de tres leches (20 personas)','Pasteles','🍰'],
    ['Pastel de vainilla (10 personas)','Pasteles','🎂'], ['Pastel de zanahoria','Pasteles','🥕'], ['Tarta de queso','Tartas','🥧'],
    ['Tarta de limón','Tartas','🥧'], ['Flan napolitano','Postres','🍮'], ['Gelatina mosaico','Postres','🍮'],
    ['Cupcakes (docena)','Individuales','🧁'], ['Galletas decoradas (docena)','Individuales','🍪'], ['Brownies (docena)','Individuales','🍫'],
    ['Donas (docena)','Individuales','🍩'], ['Mesa de postres','Eventos','🎉'], ['Relleno extra','Extras','🍓'],
    ['Decoración con fondant','Extras','🎨'], ['Figura personalizada','Extras','🧸'], ['Topper de pastel','Extras','🎀'],
    ['Velas','Extras','🕯️'], ['Caja para pastel','Extras','📦'], ['Envío a domicilio','Servicios','🛵']
  ]},
  { id:'ferreteria', nombre:'Ferretería', emoji:'🔧', productos:[
    ['Martillo','Herramientas','🔨'], ['Destornillador plano','Herramientas','🪛'], ['Destornillador de cruz','Herramientas','🪛'],
    ['Pinzas','Herramientas','🔧'], ['Llave ajustable','Herramientas','🔧'], ['Cinta métrica 5 m','Herramientas','📏'],
    ['Cúter','Herramientas','🔪'], ['Taladro','Herramientas','🛠️'], ['Brocas (juego)','Herramientas','🛠️'],
    ['Clavos (kilo)','Tornillería','📌'], ['Tornillos (caja)','Tornillería','🔩'], ['Tarugos o taquetes (bolsa)','Tornillería','🔩'],
    ['Cinta de aislar','Eléctrico','⚡'], ['Foco o bombillo LED','Eléctrico','💡'], ['Tomacorriente doble','Eléctrico','🔌'],
    ['Interruptor de luz','Eléctrico','🔌'], ['Cable eléctrico (metro)','Eléctrico','⚡'], ['Extensión eléctrica','Eléctrico','🔌'],
    ['Pintura látex (litro)','Pintura','🎨'], ['Pintura látex (galón)','Pintura','🎨'], ['Brocha','Pintura','🖌️'],
    ['Rodillo','Pintura','🖌️'], ['Lija','Pintura','🧱'], ['Silicona','Plomería','🧴'], ['Teflón','Plomería','🚰'],
    ['Llave de paso','Plomería','🚰'], ['Manguera (metro)','Plomería','🚿'], ['Candado','Seguridad','🔒'],
    ['Guantes de trabajo','Seguridad','🧤'], ['Pegamento instantáneo','Adhesivos','🧴']
  ]}
];
