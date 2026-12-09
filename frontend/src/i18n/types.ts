export type Locale = "de" | "en" | "fr" | "ar";

export interface LocaleMeta {
  code: Locale;
  label: string;
  bcp47: string;
  dir: "ltr" | "rtl";
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: "de", label: "Deutsch", bcp47: "de-DE", dir: "ltr" },
  { code: "en", label: "English", bcp47: "en-US", dir: "ltr" },
  { code: "fr", label: "Français", bcp47: "fr-FR", dir: "ltr" },
  { code: "ar", label: "العربية", bcp47: "ar", dir: "rtl" },
];

export interface InfoSectionText {
  title: string;
  description: string;
  bullets?: string[];
}

export interface InfoPageText {
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  sections: InfoSectionText[];
}

export interface TranslationDict {
  common: {
    brandSubtitle: string;
    languageLabel: string;
    loading: string;
    refresh: string;
    save: string;
    cancel: string;
    logout: string;
    login: string;
    register: string;
    openDemoShop: string;
    startAccount: string;
    learnMore: string;
    readyLocalTitle: string;
    readyLocalSubtitle: string;
    wave1Badge: string;
    menuToggle: string;
  };
  nav: {
    platform: string;
    pos: string;
    store: string;
    dashboard: string;
    features: string;
    about: string;
    contact: string;
    demoShop: string;
    login: string;
    startAccount: string;
  };
  footer: {
    desc: string;
    waveNote: string;
    ecosystem: string;
    access: string;
    legal: string;
    platformOverview: string;
    posWin: string;
    store: string;
    merchantDashboard: string;
    merchantLogin: string;
    registration: string;
    viewDemoStore: string;
    admin: string;
    impressum: string;
    privacy: string;
    withdrawal: string;
    contact: string;
    copyright: string;
  };
  home: {
    heroBadge: string;
    heroTitleBefore: string;
    heroTitleHighlight: string;
    heroTitleAfter: string;
    heroDesc1: string;
    heroDesc2: string;
    heroDesc3: string;
    ctaStart: string;
    ctaDemo: string;
    pillOffline: string;
    pillRls: string;
    pillVat: string;
    mockHeader: string;
    mockBadge: string;
    mockPosDesc: string;
    mockPosTag: string;
    mockCloudDesc: string;
    mockCloudTag: string;
    mockStoreDesc: string;
    mockStoreTag: string;
    mockFlowTitle: string;
    flowSteps: { step: string; sub: string }[];
    ecoBadge: string;
    ecoTitle: string;
    ecoSubtitle: string;
    ecoCards: { title: string; desc: string; href: string }[];
    secBadge: string;
    secTitle: string;
    secSubtitle: string;
    secBullets: string[];
    localCardBadge: string;
    localCardTitle: string;
    localCardDesc: string;
    localCardDemoBtn: string;
    localCardDashBtn: string;
  };
  pages: {
    platform: InfoPageText;
    pos: InfoPageText;
    store: InfoPageText;
    dashboardInfo: InfoPageText;
    features: InfoPageText;
    about: InfoPageText;
  };
  contact: {
    badge: string;
    title: string;
    subtitle: string;
    marketLabel: string;
    localNotice: string;
    sentTitle: string;
    sentDesc: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    msgLabel: string;
    msgPlaceholder: string;
    submitBtn: string;
  };
  legal: {
    warningBold: string;
    warningText: string;
    docs: Record<string, { title: string; summary: string }>;
    fallbackTitle: string;
    fallbackSummary: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    email: string;
    password: string;
    passwordMin: string;
    loginBtn: string;
    loginBusy: string;
    loginError: string;
    demoHeading: string;
    demoMerchant: string;
    demoAdmin: string;
    noAccount: string;
    createAccountLink: string;
    regTitle: string;
    regSubtitle: string;
    fullName: string;
    fullNamePlaceholder: string;
    emailPlaceholder: string;
    companyName: string;
    companyPlaceholder: string;
    storeName: string;
    storeNamePlaceholder: string;
    storeSlug: string;
    storeSlugPlaceholder: string;
    localHint: string;
    regBtn: string;
    regBusy: string;
    regError: string;
    haveAccount: string;
    loginNowLink: string;
  };
  dashboard: {
    title: string;
    loading: string;
    openStore: string;
    storePreview: string;
    tabs: {
      overview: string;
      products: string;
      orders: string;
      store: string;
      customers: string;
      settings: string;
    };
    shortTabs: {
      overview: string;
      products: string;
      orders: string;
      store: string;
      customers: string;
      settings: string;
    };
    kpi: {
      totalOrders: string;
      openSuffix: string;
      dispatchedRevenue: string;
      orderVolumePrefix: string;
      activeProducts: string;
      lowStockSuffix: string;
      customers: string;
      posDevicesPrefix: string;
    };
    ledger: {
      title: string;
      dispatched: string;
      collected: string;
      pendingCod: string;
      externalPrepaid: string;
      refunds: string;
    };
    recentActivity: string;
    products: {
      newTitle: string;
      skuPh: string;
      namePh: string;
      pricePh: string;
      stockPh: string;
      vat19: string;
      vat7: string;
      vat0: string;
      noCategory: string;
      descPh: string;
      saveBtn: string;
      categoriesTitle: string;
      newCatPh: string;
      catalogTitle: string;
      searchPh: string;
      colProduct: string;
      colPriceVat: string;
      colStock: string;
      colStatus: string;
      colActions: string;
      available: string;
      reserved: string;
      statusOnline: string;
      statusArchived: string;
      uploadImage: string;
      archiveBtn: string;
      vatLabel: string;
    };
    orders: {
      title: string;
      empty: string;
      pickup: string;
      shipping: string;
      cod: string;
      bankTransfer: string;
      saleConvertedAt: string;
      acceptBtn: string;
      rejectBtn: string;
      readyBtn: string;
      shipBtn: string;
      handoverBtn: string;
      cancelBtn: string;
      confirmBankBtn: string;
      confirmCodBtn: string;
    };
    storeTab: {
      identityTitle: string;
      namePh: string;
      taglinePh: string;
      primaryColor: string;
      accentColor: string;
      publicToggle: string;
      saveBtn: string;
      zonesTitle: string;
      zoneNamePh: string;
      addZoneBtn: string;
    };
    customersTab: {
      title: string;
      ordersSuffix: string;
      empty: string;
    };
    settingsTab: {
      title: string;
      phase4Note: string;
      tokenWarning: string;
      deviceNamePh: string;
      registerBtn: string;
      revokeBtn: string;
      statusPrefix: string;
    };
    notices: {
      productCreated: string;
      imageUploaded: string;
      productArchived: string;
      orderUpdated: string;
      paymentConfirmed: string;
      storeSaved: string;
      zoneAdded: string;
      categoryCreated: string;
      deviceRegistered: string;
      deviceRevoked: string;
    };
  };
  storefront: {
    loading: string;
    unavailableTitle: string;
    unavailableFallback: string;
    independentBadge: string;
    cartBtn: string;
    heroNote: string;
    allProducts: string;
    searchPh: string;
    defaultDesc: string;
    inclVat: string;
    availableSuffix: string;
    outOfStock: string;
    addToCart: string;
    trackTitle: string;
    orderNumPh: string;
    tokenPh: string;
    trackBtn: string;
    statusPrefix: string;
    totalPrefix: string;
    paymentPrefix: string;
    trackingRefPrefix: string;
    createdPrefix: string;
    footerLegalNote: string;
    drawerTitle: string;
    orderSuccessTitle: string;
    orderNumLabel: string;
    tokenLabel: string;
    totalLabel: string;
    copyToTrackBtn: string;
    cartEmpty: string;
    subtotal: string;
    custNamePh: string;
    custEmailPh: string;
    custPhonePh: string;
    fulfillShipping: string;
    fulfillPickup: string;
    streetPh: string;
    postalPh: string;
    cityPh: string;
    payBank: string;
    payCod: string;
    placeOrderBtn: string;
    emptyCatalog: string;
  };
  admin: {
    loading: string;
    accessDeniedTitle: string;
    accessDeniedMsg: string;
    loginAsAdminBtn: string;
    badge: string;
    merchants: string;
    stores: string;
    orders: string;
    systemHealth: string;
    tenantsTitle: string;
    suspendBtn: string;
    activateBtn: string;
    plansTitle: string;
    maxProducts: string;
    posDevice: string;
    perMonth: string;
    auditTitle: string;
  };
}
