import type { Locale } from "./locales";

type Studio = {
  studio: string;
  talk: string;
  loading: string;
  overline: string;
  title: string;
  accent: string;
  intro: string;
  deposit: string;
  quote: string;
  quoteShort: string;
  drag: string;
  brands: string;
  more: string;
};

export const studioCopy: Record<Locale, Studio> = {
  es: {
    studio: "Estudio", talk: "Hablemos", loading: "Cargando estudio",
    overline: "Estudio digital · México", title: "Diseño web", accent: "para vender.",
    intro: "Soy Bryan. Creo sitios web, tiendas en línea y software a medida para que tus clientes compren o reserven en pocos pasos.",
    deposit: "50 % de anticipo",
    quote: "Cotizar mi web", quoteShort: "Cotizar", drag: "Toca o desliza para cambiar",
    brands: "Marcas con las que he trabajado", more: "Tarjetas, firmas y kits digitales",
  },
  en: {
    studio: "Studio", talk: "Let’s talk", loading: "Loading studio",
    overline: "Digital studio · Mexico", title: "Web design", accent: "built to sell.",
    intro: "I’m Bryan. I build websites, online stores and custom software that make it easy for your customers to buy or book.",
    deposit: "50% upfront",
    quote: "Get a quote", quoteShort: "Get a quote", drag: "Tap or swipe to switch",
    brands: "Brands I’ve worked with", more: "Cards, signatures and digital kits",
  },
  pt: {
    studio: "Estúdio", talk: "Vamos falar", loading: "Carregando estúdio",
    overline: "Estúdio digital · México", title: "Web design", accent: "para vender.",
    intro: "Sou o Bryan. Crio sites, lojas virtuais e software sob medida para seus clientes comprarem ou agendarem em poucos passos.",
    deposit: "50% de entrada",
    quote: "Fazer orçamento", quoteShort: "Orçamento", drag: "Toque ou deslize para mudar",
    brands: "Marcas com as quais trabalhei", more: "Cartões, assinaturas e kits digitais",
  },
  de: {
    studio: "Studio", talk: "Kontakt", loading: "Studio lädt",
    overline: "Digitalstudio · Mexiko", title: "Webdesign,", accent: "das verkauft.",
    intro: "Ich bin Bryan. Ich baue Websites, Shops und Software nach Maß, damit deine Kunden in wenigen Schritten kaufen oder buchen können.",
    deposit: "50 % Anzahlung",
    quote: "Preis berechnen", quoteShort: "Anfragen", drag: "Tippen oder wischen zum Wechseln",
    brands: "Marken, mit denen ich arbeite", more: "Karten, Signaturen und digitale Pakete",
  },
  fr: {
    studio: "Studio", talk: "Parlons-en", loading: "Chargement du studio",
    overline: "Studio numérique · Mexique", title: "Design web", accent: "pour vendre.",
    intro: "Je suis Bryan. Je crée des sites, des boutiques et des logiciels sur mesure pour que vos clients puissent acheter ou réserver en quelques clics.",
    deposit: "Acompte de 50 %",
    quote: "Obtenir un devis", quoteShort: "Devis", drag: "Touchez ou glissez pour changer",
    brands: "Marques avec lesquelles j’ai travaillé", more: "Cartes, signatures et kits numériques",
  },
  ja: {
    studio: "スタジオ", talk: "相談する", loading: "読み込み中",
    overline: "デジタルスタジオ · メキシコ", title: "あなた専用の", accent: "ウェブ制作。",
    intro: "ブライアンです。購入や予約まで迷わず進めるサイトやネットショップ、業務ソフトをオーダーメイドで制作します。",
    deposit: "着手金 50%",
    quote: "見積もり", quoteShort: "見積もり", drag: "タップまたはスワイプで切替",
    brands: "これまでに携わったブランド", more: "名刺、メール署名、デジタルキット",
  },
  zh: {
    studio: "工作室", talk: "聊一聊", loading: "正在加载工作室",
    overline: "数字工作室 · 墨西哥", title: "网站设计", accent: "助你销售。",
    intro: "我是 Bryan。我为你量身打造网站、网店和软件，让顾客只需几步就能完成购买或预约。",
    deposit: "预付 50%",
    quote: "获取报价", quoteShort: "报价", drag: "轻点或滑动切换",
    brands: "我合作过的品牌", more: "名片、邮件签名和数字套件",
  },
};
