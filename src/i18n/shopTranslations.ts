import type { LanguageCode } from './translations';

export type ShopCategoryId = 'all' | 'currency' | 'vip' | 'items' | 'digital';

export interface ShopTranslations {
  badge: string;
  titlePrefix: string;
  titleHighlight: string;
  subtitle: string;
  placeholderBannerTitle: string;
  placeholderBannerBody: string;
  currencyRefEyebrow: string;
  currencyRefTitle: string;
  currencyRefBody: string;
  previewControlsLabel: string;
  previewModes: {
    ready: string;
    loading: string;
    empty: string;
    error: string;
  };
  categories: Record<ShopCategoryId, string>;
  searchPlaceholder: string;
  sortLabel: string;
  sortFeatured: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  placeholderBadge: string;
  samplePriceTag: string;
  tbdLabel: string;
  priceDisclaimer: string;
  addToCart: string;
  addedToCart: string;
  inCartQty: string;
  viewDetails: string;
  buyDemoBtn: string;
  buyDisabledNote: string;
  includesTitle: string;
  specsTitle: string;
  deliveryLabel: string;
  platformLabel: string;
  currencyUnitLabel: string;
  quantityLabel: string;
  closeModal: string;
  openCart: string;
  cartTitle: string;
  cartSubtitle: string;
  cartEmptyTitle: string;
  cartEmptyBody: string;
  cartBrowseCta: string;
  cartClear: string;
  cartRemove: string;
  cartSampleSubtotal: string;
  cartEstCoins: string;
  cartRecipientLabel: string;
  cartRecipientPlaceholder: string;
  cartRecipientError: string;
  cartSignInHint: string;
  cartCheckoutDisabledBtn: string;
  cartDemoNoticeTitle: string;
  cartDemoNoticeBody: string;
  cartDemoPreviewBtn: string;
  cartDemoPreviewBanner: string;
  loadingLabel: string;
  emptyFilterTitle: string;
  emptyFilterBody: string;
  emptyResetBtn: string;
  emptyCatalogTitle: string;
  emptyCatalogBody: string;
  errorTitle: string;
  errorBody: string;
  errorRetryBtn: string;
  backToHome: string;
}

const EN_SHOP: ShopTranslations = {
  badge: 'Bort Studios • Official Web Shop Preview',
  titlePrefix: 'Global Era RP',
  titleHighlight: 'Storefront',
  subtitle:
    'Browse sample digital packages, VIP memberships, cosmetic in-game passes, and official Global Era Credits currency bundles ahead of launch.',
  placeholderBannerTitle: 'Placeholder Storefront — Demo Checkout Only',
  placeholderBannerBody:
    'All items, descriptions, and sample prices below are placeholders pending final Bort Studios approval. Payments and live fulfillment remain disabled until gateway integration is configured.',
  currencyRefEyebrow: 'Official In-Game Currency Reference',
  currencyRefTitle: 'GE Coins (Global Era Credits)',
  currencyRefBody:
    'Official gold-and-silver Global Era currency emblem used across upcoming Mobile & PC store bundles, cosmetic unlocks, and non-pay-to-win seasonal drops.',
  previewControlsLabel: 'UI State Preview:',
  previewModes: {
    ready: 'Catalog',
    loading: 'Loading',
    empty: 'Empty',
    error: 'Error',
  },
  categories: {
    all: 'All Categories',
    currency: 'GE Currency',
    vip: 'VIP Packages',
    items: 'In-Game Items',
    digital: 'Digital Products',
  },
  searchPlaceholder: 'Search sample packs, VIP tiers, or items...',
  sortLabel: 'Sort by',
  sortFeatured: 'Featured',
  sortPriceAsc: 'Sample Price: Low to High',
  sortPriceDesc: 'Sample Price: High to Low',
  placeholderBadge: 'PLACEHOLDER',
  samplePriceTag: 'Sample TBD',
  tbdLabel: 'Final price pending approval',
  priceDisclaimer: 'Sample placeholder price only — final pricing subject to Bort Studios sign-off.',
  addToCart: 'Add to Cart',
  addedToCart: 'Added to Cart',
  inCartQty: 'In Cart',
  viewDetails: 'Details',
  buyDemoBtn: 'Checkout Disabled (Demo)',
  buyDisabledNote: 'Live payments are disabled until payment integration is approved.',
  includesTitle: 'Sample Package Contents',
  specsTitle: 'Placeholder Specifications',
  deliveryLabel: 'Delivery Method',
  platformLabel: 'Platform Compatibility',
  currencyUnitLabel: 'In-Game Currency',
  quantityLabel: 'Quantity',
  closeModal: 'Close details',
  openCart: 'Cart',
  cartTitle: 'Shopping Cart',
  cartSubtitle: 'Placeholder Preview • Payments Disabled',
  cartEmptyTitle: 'Your shopping cart is empty',
  cartEmptyBody:
    'Add any placeholder item, VIP tier, or GE Coin currency pack to preview cart calculations and checkout behavior.',
  cartBrowseCta: 'Browse Catalog',
  cartClear: 'Clear Cart',
  cartRemove: 'Remove',
  cartSampleSubtotal: 'Sample Subtotal (Placeholder)',
  cartEstCoins: 'Total GE Coins Preview',
  cartRecipientLabel: 'Target Citizen / In-Game Handle (Preview)',
  cartRecipientPlaceholder: 'e.g. @citizen_handle or Account ID',
  cartRecipientError: 'Enter a valid Citizen handle or sign in above before running demo summary.',
  cartSignInHint: 'Log in with Citizen Portal',
  cartCheckoutDisabledBtn: 'Checkout Disabled — Gateway Pending',
  cartDemoNoticeTitle: 'Demo Mode Active',
  cartDemoNoticeBody:
    'Real purchases cannot be processed yet. You can inspect item totals or simulate a dry-run order check without charging any card.',
  cartDemoPreviewBtn: 'Validate Cart in Demo Mode',
  cartDemoPreviewBanner:
    'Demo validation succeeded — no charge made and no order transmitted until live checkout is enabled.',
  loadingLabel: 'Loading shop catalog preview...',
  emptyFilterTitle: 'No Matching Placeholder Items',
  emptyFilterBody:
    'Try clearing your search keyword or switching to another shop category to view sample products.',
  emptyResetBtn: 'Reset Filters',
  emptyCatalogTitle: 'No Products Available Yet',
  emptyCatalogBody:
    'The store catalog is currently empty or offline while product batches are prepared for release.',
  errorTitle: 'Unable to Load Shop Catalog',
  errorBody:
    'A temporary catalog loading error occurred in this preview state. Retry fetching the sample product list.',
  errorRetryBtn: 'Retry Loading Catalog',
  backToHome: 'Back to Overview',
};

export const SHOP_TRANSLATIONS: Record<LanguageCode, ShopTranslations> = {
  en: EN_SHOP,
  es: {
    ...EN_SHOP,
    badge: 'Bort Studios • Vista Previa de Tienda',
    titlePrefix: 'Tienda Oficial',
    titleHighlight: 'Global Era RP',
    subtitle:
      'Explora paquetes digitales de muestra, membresías VIP, artículos cosméticos y lotes de moneda oficial GE Coin antes del lanzamiento.',
    placeholderBannerTitle: 'Catálogo de Muestra — Pago Deshabilitado (Modo Demo)',
    placeholderBannerBody:
      'Todos los productos y precios son temporales hasta la aprobación final de Bort Studios. Los pagos reales están desactivados.',
    currencyRefEyebrow: 'Referencia Oficial de Moneda',
    currencyRefTitle: 'GE Coins (Créditos Global Era)',
    currencyRefBody:
      'Emblema oficial dorado y plateado de la moneda del juego para paquetes en Móvil y PC sin mecánicas pay-to-win.',
    previewControlsLabel: 'Vista de Estado:',
    previewModes: { ready: 'Catálogo', loading: 'Cargando', empty: 'Vacío', error: 'Error' },
    categories: {
      all: 'Todo',
      currency: 'Moneda GE',
      vip: 'Paquetes VIP',
      items: 'Artículos',
      digital: 'Productos Digitales',
    },
    searchPlaceholder: 'Buscar artículos, VIP o monedas de muestra...',
    sortFeatured: 'Destacados',
    sortPriceAsc: 'Precio muestra: Menor a mayor',
    sortPriceDesc: 'Precio muestra: Mayor a menor',
    placeholderBadge: 'MUESTRA',
    samplePriceTag: 'Precio por definir',
    tbdLabel: 'Precio final pendiente de aprobación',
    addToCart: 'Añadir al Carrito',
    viewDetails: 'Ver Detalles',
    buyDemoBtn: 'Pago Deshabilitado (Demo)',
    openCart: 'Carrito',
    cartTitle: 'Carrito de Compras',
    cartEmptyTitle: 'Tu carrito está vacío',
    cartBrowseCta: 'Ver Catálogo',
    cartCheckoutDisabledBtn: 'Pago Deshabilitado — Pasarela Pendiente',
    errorTitle: 'No se pudo cargar el catálogo',
    errorRetryBtn: 'Reintentar',
    backToHome: 'Volver al Inicio',
  },
  fr: {
    ...EN_SHOP,
    badge: 'Bort Studios • Aperçu Boutique Officielle',
    titlePrefix: 'Boutique',
    titleHighlight: 'Global Era RP',
    subtitle:
      'Découvrez les packs numériques d’exemple, abonnements VIP, objets en jeu et lots de monnaie GE Coin avant l’ouverture.',
    placeholderBannerTitle: 'Catalogue Provisoire — Paiement Désactivé (Démo)',
    placeholderBannerBody:
      'Les articles et tarifs affichés sont provisoires en attente de validation finale par Bort Studios.',
    currencyRefEyebrow: 'Référence Monnaie Officielle',
    currencyRefTitle: 'GE Coins (Crédits Global Era)',
    currencyRefBody:
      'Emblème officiel or et argent de la monnaie du jeu pour les packs Mobile & PC et les objets cosmétiques sans pay-to-win.',
    previewControlsLabel: 'État UI :',
    previewModes: { ready: 'Catalogue', loading: 'Chargement', empty: 'Vide', error: 'Erreur' },
    categories: {
      all: 'Toutes',
      currency: 'Monnaie GE',
      vip: 'Packs VIP',
      items: 'Objets en jeu',
      digital: 'Produits Numériques',
    },
    searchPlaceholder: 'Rechercher un pack ou objet d’exemple...',
    sortFeatured: 'Mis en avant',
    sortPriceAsc: 'Tarif : croissant',
    sortPriceDesc: 'Tarif : décroissant',
    placeholderBadge: 'PROVISOIRE',
    samplePriceTag: 'Tarif à confirmer',
    tbdLabel: 'Tarif final en attente de validation',
    addToCart: 'Ajouter',
    viewDetails: 'Détails',
    buyDemoBtn: 'Paiement Désactivé (Démo)',
    openCart: 'Panier',
    cartTitle: 'Panier',
    cartEmptyTitle: 'Votre panier est vide',
    cartCheckoutDisabledBtn: 'Paiement Désactivé — En Attente',
    errorTitle: 'Impossible de charger la boutique',
    errorRetryBtn: 'Réessayer',
    backToHome: 'Retour Accueil',
  },
  pt: {
    ...EN_SHOP,
    badge: 'Bort Studios • Prévia da Loja Oficial',
    titlePrefix: 'Loja Oficial',
    titleHighlight: 'Global Era RP',
    subtitle:
      'Confira pacotes digitais de exemplo, planos VIP, itens no jogo e pacotes da moeda oficial GE Coin antes do lançamento.',
    placeholderBannerTitle: 'Loja Provisória — Checkout Desativado (Demo)',
    placeholderBannerBody:
      'Todos os itens e preços são exemplos provisórios aguardando aprovação final da Bort Studios.',
    currencyRefEyebrow: 'Referência Oficial de Moeda',
    currencyRefTitle: 'GE Coins (Créditos Global Era)',
    currencyRefBody:
      'Emblema oficial em ouro e prata da moeda do jogo para pacotes Mobile & PC e cosméticos sem vantagens pay-to-win.',
    previewControlsLabel: 'Estado UI:',
    previewModes: { ready: 'Catálogo', loading: 'Carregando', empty: 'Vazio', error: 'Erro' },
    categories: {
      all: 'Todos',
      currency: 'Moeda GE',
      vip: 'Pacotes VIP',
      items: 'Itens no Jogo',
      digital: 'Produtos Digitais',
    },
    searchPlaceholder: 'Buscar itens de exemplo ou pacotes VIP...',
    sortFeatured: 'Destaques',
    sortPriceAsc: 'Preço: menor ao maior',
    sortPriceDesc: 'Preço: maior ao menor',
    placeholderBadge: 'EXEMPLO',
    samplePriceTag: 'Preço a definir',
    tbdLabel: 'Preço final aguardando aprovação',
    addToCart: 'Adicionar',
    viewDetails: 'Detalhes',
    buyDemoBtn: 'Checkout Desativado (Demo)',
    openCart: 'Carrinho',
    cartTitle: 'Carrinho de Compras',
    cartEmptyTitle: 'Seu carrinho está vazio',
    cartCheckoutDisabledBtn: 'Pagamento Desativado — Aguardando Gateway',
    errorTitle: 'Erro ao carregar o catálogo',
    errorRetryBtn: 'Tentar Novamente',
    backToHome: 'Voltar ao Início',
  },
  de: {
    ...EN_SHOP,
    badge: 'Bort Studios • Offizielle Shop-Vorschau',
    titlePrefix: 'Global Era RP',
    titleHighlight: 'Webshop',
    subtitle:
      'Entdecke Beispielpakete, VIP-Mitgliedschaften, kosmetische In-Game-Pässe und offizielle GE Coin Währungspakete vor dem Launch.',
    placeholderBannerTitle: 'Platzhalter-Katalog — Checkout Deaktiviert (Demo)',
    placeholderBannerBody:
      'Alle gezeigten Produkte und Beispielpreise sind vorläufig bis zur endgültigen Freigabe durch Bort Studios.',
    currencyRefEyebrow: 'Offizielle Spielwährung',
    currencyRefTitle: 'GE Coins (Global Era Credits)',
    currencyRefBody:
      'Offizielles Gold-Silber-Währungsemblem für kommende Mobile- & PC-Pakete und rein kosmetische Inhalte ohne Pay-to-Win.',
    previewControlsLabel: 'UI-Status:',
    previewModes: { ready: 'Katalog', loading: 'Laden', empty: 'Leer', error: 'Fehler' },
    categories: {
      all: 'Alle Kategorien',
      currency: 'GE Währung',
      vip: 'VIP-Pakete',
      items: 'In-Game-Items',
      digital: 'Digitale Produkte',
    },
    searchPlaceholder: 'Beispielprodukte oder VIP durchsuchen...',
    sortFeatured: 'Empfohlen',
    sortPriceAsc: 'Beispielpreis: aufsteigend',
    sortPriceDesc: 'Beispielpreis: absteigend',
    placeholderBadge: 'PLATZHALTER',
    samplePriceTag: 'Beispielpreis',
    tbdLabel: 'Endgültiger Preis steht noch aus',
    addToCart: 'In den Warenkorb',
    viewDetails: 'Details',
    buyDemoBtn: 'Checkout Deaktiviert (Demo)',
    openCart: 'Warenkorb',
    cartTitle: 'Warenkorb',
    cartEmptyTitle: 'Dein Warenkorb ist leer',
    cartCheckoutDisabledBtn: 'Checkout Deaktiviert — Zahlung Ausstehend',
    errorTitle: 'Shop-Katalog konnte nicht geladen werden',
    errorRetryBtn: 'Erneut versuchen',
    backToHome: 'Zurück zur Übersicht',
  },
  tr: {
    ...EN_SHOP,
    badge: 'Bort Studios • Resmi Mağaza Önizlemesi',
    titlePrefix: 'Global Era RP',
    titleHighlight: 'Mağazası',
    subtitle:
      'Açılış öncesinde örnek dijital paketleri, VIP üyeliklerini, oyun içi kozmetik hakları ve resmi GE Coin para birimi paketlerini inceleyin.',
    placeholderBannerTitle: 'Örnek Katalog — Ödeme Devre Dışı (Demo Modu)',
    placeholderBannerBody:
      'Gösterilen tüm ürünler ve örnek fiyatlar Bort Studios final onayı bekleyen taslaklardır. Canlı ödeme devre dışıdır.',
    currencyRefEyebrow: 'Resmi Oyun İçi Para Birimi Referansı',
    currencyRefTitle: 'GE Coin (Global Era Kredisi)',
    currencyRefBody:
      'Mobil ve PC mağaza paketleri ile pay-to-win içermeyen kozmetik ürünler için kullanılan resmi altın-gümüş Global Era para birimi amblemi.',
    previewControlsLabel: 'Durum Önizleme:',
    previewModes: { ready: 'Katalog', loading: 'Yükleniyor', empty: 'Boş', error: 'Hata' },
    categories: {
      all: 'Tümü',
      currency: 'GE Para Birimi',
      vip: 'VIP Paketleri',
      items: 'Oyun İçi Ürünler',
      digital: 'Dijital Ürünler',
    },
    searchPlaceholder: 'Örnek paket, VIP veya ürün ara...',
    sortFeatured: 'Öne Çıkanlar',
    sortPriceAsc: 'Örnek Fiyat: Artan',
    sortPriceDesc: 'Örnek Fiyat: Azalan',
    placeholderBadge: 'ÖRNEK TASLAK',
    samplePriceTag: 'Örnek Fiyat',
    tbdLabel: 'Final fiyat onay bekliyor',
    addToCart: 'Sepete Ekle',
    viewDetails: 'Detaylar',
    buyDemoBtn: 'Ödeme Devre Dışı (Demo)',
    openCart: 'Sepet',
    cartTitle: 'Alışveriş Sepeti',
    cartEmptyTitle: 'Sepetiniz şu an boş',
    cartCheckoutDisabledBtn: 'Ödeme Devre Dışı — Altyapı Bekleniyor',
    errorTitle: 'Mağaza Kataloğu Yüklenemedi',
    errorRetryBtn: 'Tekrar Dene',
    backToHome: 'Ana Sayfaya Dön',
  },
};
