# Graph Report - tienda-directa  (2026-12-21)

## Corpus Check
- 104 files · ~59,428 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .ico 1, .webmanifest 1)

## Summary
- 550 nodes · 692 edges · 82 communities (34 shown, 48 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 37 edges (avg confidence: 0.89)
- Token cost: 0 input · 607,937 output

## Community Hubs (Navigation)
- Astro y Cálculo de Carrito
- Componentes UI y Estilos
- Notificaciones por Email
- Configuración del Proyecto
- Hero y Carrusel
- Carrito (JavaScript)
- Admin de Órdenes
- CI/CD y Despliegue
- Render STL (Blender)
- Reglas Landing (.agents)
- Reglas Landing (.claude)
- Resina Gris: Busto y Miniaturas
- Cliente de Carrito
- Reglas Figma (.agents)
- Reglas Figma (.claude)
- PETG: Repuesto y Soporte
- Skills y Herramientas Figma
- Reglas Companion Landing
- PLA+: Organizador y Test
- Runtime Vercel (Patch)
- Login de Admin
- Configuración TypeScript
- Anillo (Resina Castable)
- Carcasa (ASA)
- Gancho (TPU)
- Imagen: Apple Touch Icon
- Imagen: Pieza de Impresora
- Dados (Resina Transparente)
- Miniatura Mago (Resina)
- Prototipo (Nylon PA12)
- Imagen: Icono Banco
- Imagen: Logo MACH
- Imagen: Busto Placeholder
- Imagen: Joyería Placeholder
- Imagen: Prototipo Placeholder
- Validación de Secretos
- Config de Vercel
- Estados de Componentes (.agents)
- Estados de Componentes (.claude)
- Imagen: Dados Placeholder
- Imagen: Placeholder Genérico
- Imagen: Gancho Placeholder
- Imagen: Organizador Placeholder
- Service Worker
- Escala Tipográfica (.agents)
- Preguntas de Intake (.agents)
- Selección de Layout (.agents)
- Estilos de Texto (.agents)
- Errores Comunes (.agents)
- Requisitos de Envío (.agents)
- Tokens de Espaciado (.agents)
- Ajuste Tipográfico (.agents)
- Escala Tipográfica (.claude)
- Preguntas de Intake (.claude)
- Selección de Layout (.claude)
- Estilos de Texto (.claude)
- Errores Comunes (.claude)
- Requisitos de Envío (.claude)
- Tokens de Espaciado (.claude)
- Ajuste Tipográfico (.claude)
- Archivo de Cookies
- Índice de Memoria (MEMORY)
- Reglas para Robots

## God Nodes (most connected - your core abstractions)
1. `astro` - 13 edges
2. `checkRateLimit()` - 12 edges
3. `POST()` - 11 edges
4. `main()` - 9 edges
5. `loadCart()` - 8 edges
6. `renderCart()` - 8 edges
7. `ensureTableInitialized()` - 8 edges
8. `getOrder()` - 8 edges
9. `updateOrderStatus()` - 8 edges
10. `updateOrderPayment()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `figma-designer skill (Figma Designer)` --semantically_similar_to--> `figma-designer skill (Figma Designer)`  [INFERRED] [semantically similar]
  .agents/skills/figma-designer/SKILL.md → .claude/skills/figma-designer/SKILL.md
- `landing-page-design skill` --semantically_similar_to--> `landing-page-design skill`  [INFERRED] [semantically similar]
  .agents/skills/landing-page-design/SKILL.md → .claude/skills/landing-page-design/SKILL.md
- `Nested radius rule (inner radius = outer radius minus gap)` --semantically_similar_to--> `Nested radius formula (B3)`  [INFERRED] [semantically similar]
  .agents/skills/figma-designer/SKILL.md → .agents/skills/landing-page-design/SKILL.md
- `Dark mode background palette (six allowed hex values)` --semantically_similar_to--> `Dark mode background colors (B4)`  [INFERRED] [semantically similar]
  .agents/skills/figma-designer/SKILL.md → .agents/skills/landing-page-design/SKILL.md
- `Icon rules (Phosphor, Solar, Iconamoon; single stroke weight; SVG import)` --semantically_similar_to--> `Icon rules (B6: Phosphor, Solar, Iconamoon)`  [INFERRED] [semantically similar]
  .agents/skills/figma-designer/SKILL.md → .agents/skills/landing-page-design/SKILL.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Visual system values shared by figma-designer and landing-page-design skills** — _agents_skills_figma_designer_skill_nested_radius_rule, _agents_skills_landing_page_design_skill_nested_radius_formula, _agents_skills_figma_designer_skill_motion_bezier, _agents_skills_landing_page_design_skill_motion_base_curve, _agents_skills_figma_designer_skill_content_rules, _agents_skills_landing_page_design_skill_content_realism, _agents_skills_figma_designer_skill_dark_mode_backgrounds, _agents_skills_landing_page_design_skill_dark_mode_backgrounds [INFERRED 0.95]
- **Design skill files duplicated under .agents and .claude** — _agents_skills_figma_designer_skill_figma_designer, _claude_skills_figma_designer_skill_figma_designer, _agents_skills_landing_page_design_skill_landing_page_design, _claude_skills_landing_page_design_skill_landing_page_design [INFERRED 0.95]
- **Foundations token showcase and binding workflow** — _agents_skills_figma_designer_skill_foundations_frame, _agents_skills_figma_designer_skill_bind_dont_type, _agents_skills_figma_designer_skill_two_layer_color_tokens, _agents_skills_figma_designer_skill_spacing_tokens, _agents_skills_figma_designer_skill_radius_tokens, _agents_skills_figma_designer_skill_named_text_styles [EXTRACTED 1.00]
- **Línea de productos en resina** — src_content_productos_anillo_personalizado_anillo_joyería_castable, src_content_productos_busto_coleccion_busto_coleccionable_112, src_content_productos_dados_resina_set_7_dados_resina_transparente, src_content_productos_miniatura_dragon_dragón_articulado_resina, src_content_productos_miniatura_guerrero_guerrero_28_mm_resina, src_content_productos_miniatura_mago_mago_hechicero_resina_54_mm [EXTRACTED 1.00]
- **Línea de productos en filamento** — src_content_productos_carcasa_electronica_carcasa_raspberry_pi_asa, src_content_productos_gancho_pared_ganchos_pared_fuertes_tpu, src_content_productos_organizador_escritorio_organizador_modular_pla, src_content_productos_prototipo_funcional_prototipo_mecánico_nylon, src_content_productos_repuesto_lavadora_manija_lavadora_petg, src_content_productos_soporte_impresora_soporte_filamento_petg, src_content_productos_test_producto_producto_de_prueba_auto_deploy [EXTRACTED 1.00]
- **Miniaturas de resina para gaming y pintura** — src_content_productos_miniatura_dragon_dragón_articulado_resina, src_content_productos_miniatura_guerrero_guerrero_28_mm_resina, src_content_productos_miniatura_mago_mago_hechicero_resina_54_mm [INFERRED 0.85]
- **Placeholder SVG composition: illustration, printer diagram, green palette, and its stated subject** — public_images_placeholders_printer_part_illustration, public_images_placeholders_printer_part_printer_diagram, public_images_placeholders_printer_part_green_palette, public_images_placeholders_printer_part_functional_part_concept [INFERRED 0.85]

## Communities (82 total, 48 thin omitted)

### Community 0 - "Astro y Cálculo de Carrito"
Cohesion: 0.07
Nodes (49): astro, CartItem, CartTotals, SHIPPING_COST, SHIPPING_FREE_THRESHOLD, ensureTableInitialized(), getOrder(), getOrderByIdempotencyKey() (+41 more)

### Community 1 - "Componentes UI y Estilos"
Cohesion: 0.05
Nodes (17): benefits, Props, faqs, features, footerLinks, Props, social, navLinks (+9 more)

### Community 2 - "Notificaciones por Email"
Cohesion: 0.10
Nodes (33): formatPrice(), getTransporter(), sendContactNotificationEmail(), sendNewsletterConfirmationEmail(), sendOrderConfirmationEmail(), SMTP_PORT, confirmSubscription(), initNewsletterTable() (+25 more)

### Community 3 - "Configuración del Proyecto"
Cohesion: 0.07
Nodes (37): allowScripts, esbuild, dependencies, astro@^5.15.9, @astrojs/sitemap@^3.7.4, @astrojs/vercel@^8.2.11, nodemailer@^10.6.6, @phosphor-icons/core@^2.1.1 (+29 more)

### Community 4 - "Hero y Carrusel"
Cohesion: 0.07
Nodes (25): destacados, moveCarousel(), nextBtn, prevBtn, progressItems, proofItems, Props, startAutoSlide() (+17 more)

### Community 5 - "Carrito (JavaScript)"
Cohesion: 0.13
Nodes (26): addToCart(), attachItemListeners(), calcTotals(), cartButton, cartClose, cartCount, cartDropdown, cartEmpty (+18 more)

### Community 6 - "Admin de Órdenes"
Cohesion: 0.09
Nodes (17): @vercel/postgres@^0.10.0, @vercel/postgres, initTable(), estadoBadgeColors, estadoLabels, estados, orders, page (+9 more)

### Community 7 - "CI/CD y Despliegue"
Cohesion: 0.10
Nodes (20): runs-on, steps, jobs, check-and-deploy, name, on, repository_dispatch, workflow_dispatch (+12 more)

### Community 8 - "Render STL (Blender)"
Cohesion: 0.19
Nodes (10): agregar_material(), animar_rotacion(), configurar_camara(), configurar_luces(), configurar_mundo(), configurar_render(), importar_y_preparar(), leer_stl_binario() (+2 more)

### Community 9 - "Reglas Landing (.agents)"
Cohesion: 0.17
Nodes (5): @allen-baler contribution credit (PR #1), Navigation motion patterns (B7: floating nav, mobile menu, staggered link entrance), Page structure (A2: above the fold, mid page, bottom), Tagline reveal section (B11, mandatory), taste-skill adaptation credit (Leon Lin, MIT)

### Community 10 - "Reglas Landing (.claude)"
Cohesion: 0.17
Nodes (5): @allen-baler contribution credit (PR #1), Navigation motion patterns (B7: floating nav, mobile menu, staggered link entrance), Page structure (A2: above the fold, mid page, bottom), Tagline reveal section (B11, mandatory), taste-skill adaptation credit (Leon Lin, MIT)

### Community 11 - "Resina Gris: Busto y Miniaturas"
Cohesion: 0.18
Nodes (12): Busto Coleccionable 1:12, Categoría: resina, Precio: 24990, Resina Standard Gris, Categoría: resina, Dragón Articulado Resina, Precio: 12990, Resina Standard Gris (+4 more)

### Community 12 - "Cliente de Carrito"
Cohesion: 0.32
Nodes (9): addToCart(), CartItem, getCart(), loadCart(), removeFromCart(), saveCart(), updateQuantity(), validateItem() (+1 more)

### Community 13 - "Reglas Figma (.agents)"
Cohesion: 0.20
Nodes (4): Foundations frame (canvas token showcase), Named text styles (Heading, Title, Body, Button, Caption), Radius tokens (radius/0 to radius/full, CORNER_RADIUS scope), Spacing tokens (spacing/0 to spacing/900, GAP scope)

### Community 14 - "Reglas Figma (.claude)"
Cohesion: 0.20
Nodes (4): Foundations frame (canvas token showcase), Named text styles (Heading, Title, Body, Button, Caption), Radius tokens (radius/0 to radius/full, CORNER_RADIUS scope), Spacing tokens (spacing/0 to spacing/900, GAP scope)

### Community 15 - "PETG: Repuesto y Soporte"
Cohesion: 0.22
Nodes (9): Categoría: filamento, Lavadoras Samsung/LG/Whirlpool, Manija Lavadora PETG, PETG, Precio: 6990, Categoría: filamento, PETG, Precio: 8990 (+1 more)

### Community 16 - "Skills y Herramientas Figma"
Cohesion: 0.25
Nodes (8): figma-designer skill (Figma Designer), figma-generate-design skill, figma-generate-library skill, figma-use prerequisite skill, figma-designer skill (Figma Designer), figma-generate-design skill, figma-generate-library skill, figma-use prerequisite skill

### Community 17 - "Reglas Companion Landing"
Cohesion: 0.25
Nodes (4): landing-page-design skill, redesign-existing-projects companion skill, landing-page-design skill, redesign-existing-projects companion skill

### Community 18 - "PLA+: Organizador y Test"
Cohesion: 0.25
Nodes (8): Categoría: filamento, Organizador Modular PLA+, PLA+, Precio: 15990, Categoría: filamento, PLA Blanco, Precio: 9990, Producto de Prueba Auto-Deploy

### Community 19 - "Runtime Vercel (Patch)"
Cohesion: 0.29
Nodes (4): content, fs, content, fs

### Community 20 - "Login de Admin"
Cohesion: 0.40
Nodes (3): POST(), prerender, signPayload()

### Community 21 - "Configuración TypeScript"
Cohesion: 0.40
Nodes (4): astro/tsconfigs/strict, compilerOptions, paths, extends

### Community 22 - "Anillo (Resina Castable)"
Cohesion: 0.50
Nodes (5): Anillo Joyería Castable, Categoría: resina, Fundición en cera perdida, Precio: 18990, Resina Castable

### Community 23 - "Carcasa (ASA)"
Cohesion: 0.40
Nodes (5): ASA, Carcasa Raspberry Pi ASA, Categoría: filamento, Precio: 14990, Raspberry Pi 4/5

### Community 24 - "Gancho (TPU)"
Cohesion: 0.40
Nodes (5): Adhesivo 3M VHB, Categoría: filamento, Ganchos Pared Fuertes TPU, Precio: 7990, TPU 95A

### Community 27 - "Imagen: Apple Touch Icon"
Cohesion: 0.50
Nodes (4): Dark Rounded-Square Canvas (#1a1a1a, 180x180, rx=36, iOS home-screen icon shape), Eye Motif (white disc r=20 at canvas center with dark almond-shaped pupil, overlapping the gem's lower half), Green Gem Diamond (#4ade80 fill, 4px white stroke, rhombus in upper canvas), Tienda3D Apple Touch Icon (logo mark)

### Community 28 - "Imagen: Pieza de Impresora"
Cohesion: 0.67
Nodes (4): Functional part printed in filament (aria-label subject of the illustration), Green gradient design palette: diagonal bg #f0fdf4 to #dcfce7, greens #86efac/#bbf7d0/#4ade80/#22c55e/#16a34a/#15803d/#166534, amber #d97706 accent, soft drop shadow, SVG illustration: 3D-printed functional part placeholder (200x200, green palette), 3D printer diagram: frame, side rails, extruder/nozzle block, build plate, printed layer, layer lines

### Community 29 - "Dados (Resina Transparente)"
Cohesion: 0.50
Nodes (4): Categoría: resina, Precio: 11990, Resina Transparente UV, Set 7 Dados Resina Transparente

### Community 30 - "Miniatura Mago (Resina)"
Cohesion: 0.50
Nodes (4): Categoría: resina, Mago Hechicero Resina 54 mm, Precio: 13990, Resina Standard + Translúcida

### Community 31 - "Prototipo (Nylon PA12)"
Cohesion: 0.50
Nodes (4): Categoría: filamento, Nylon PA12, Precio: 34990, Prototipo Mecánico Nylon

### Community 32 - "Imagen: Icono Banco"
Cohesion: 1.00
Nodes (3): Classical Bank Facade Motif (Pediment with Ring Emblem, Four Columns, Stepped Base), Banco / Bank-Transfer Payment Method at Checkout, Banco (Bank) Payment Method SVG Icon

### Community 33 - "Imagen: Logo MACH"
Cohesion: 0.67
Nodes (3): Banco BCI — Chilean bank explicitly tagged as a subject of Mach in the SVG metadata, Mach payment logo — MACH wordmark SVG (single Combined-Shape path drawing M-A-C-H glyphs, diagonal linear gradient #6B00AA purple to #5582FF blue, 600x149.85 viewBox, created in Sketch 50.2), Mach — Chilean mobile payment app/service (dc:title 'Mach', dc:language Español, dc:source Chile; subjects: Mach, Aplicación, App, Chile)

### Community 34 - "Imagen: Busto Placeholder"
Cohesion: 0.67
Nodes (3): Acento ambar #d97706 en ojos y sonrisa del busto, Busto coleccionable impreso en resina (SVG placeholder, viewBox 200x200), Ilustracion placeholder monocroma para producto

### Community 35 - "Imagen: Joyería Placeholder"
Cohesion: 0.67
Nodes (3): Warm amber-and-pink palette (amber #d97706/#fcd34d, pink #fce7f3/#fbcfe8, fuchsia #e879f9, cream gradient #fffbeb to #fef3c7), Placeholder SVG illustration: Joya impresa en resina (jewelry embedded in resin), Jewelry-in-resin product motif (gold ring band with pink/fuchsia gemstone, resin flow line)

## Knowledge Gaps
- **95 isolated node(s):** `astro/tsconfigs/strict`, `figma-use prerequisite skill`, `figma-generate-design skill`, `figma-generate-library skill`, `Foundations frame (canvas token showcase)` (+90 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 303 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **48 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `astro` connect `Astro y Cálculo de Carrito` to `Notificaciones por Email`, `Configuración del Proyecto`, `Hero y Carrusel`, `Admin de Órdenes`, `Login de Admin`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict`, `figma-use prerequisite skill`, `figma-generate-design skill` to the rest of the system?**
  _95 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Astro y Cálculo de Carrito` be split into smaller, more focused modules?**
  _Cohesion score 0.06721311475409836 - nodes in this community are weakly interconnected._
- **Why does `@phosphor-icons/core` connect `Configuración del Proyecto` to `Componentes UI y Estilos`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `Componentes UI y Estilos` be split into smaller, more focused modules?**
  _Cohesion score 0.05052790346907994 - nodes in this community are weakly interconnected._
- **Why does `@vercel/postgres` connect `Admin de Órdenes` to `Astro y Cálculo de Carrito`, `Notificaciones por Email`, `Configuración del Proyecto`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `Notificaciones por Email` be split into smaller, more focused modules?**
  _Cohesion score 0.10256410256410256 - nodes in this community are weakly interconnected._