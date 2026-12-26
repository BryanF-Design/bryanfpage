import type { Locale } from "./locales";

type Studio = {
  studio: string;
  talk: string;
  loading: string;
  overline: string;
  title: string;
  accent: string;
  intro: string;
  quote: string;
  quoteShort: string;
  drag: string;
  brands: string;
  more: string;
};

export const studioCopy: Record<Locale, Studio> = {
  es: {
    studio: "Estudio", talk: "Hablemos", loading: "Cargando estudio",
    overline: "Estudio digital · México", title: "Diseño web", accent: "a tu medida.",
    intro: "Soy Bryan. Diseño y desarrollo sitios web, tiendas en línea y software para negocios en México.",
    quote: "Cotizar mi web", quoteShort: "Cotizar", drag: "Toca o desliza para cambiar",
    brands: "Marcas con las que he trabajado", more: "Tarjetas, firmas y kits digitales",
  },
  en: {
    studio: "Studio", talk: "Let’s talk", loading: "Loading studio",
    overline: "Digital studio · Mexico", title: "Web design", accent: "made for you.",
    intro: "I’m Bryan. I design and build websites, online stores and custom software for businesses in Mexico.",
    quote: "Get a quote", quoteShort: "Get a quote", drag: "Tap or swipe to switch",
    brands: "Brands I’ve worked with", more: "Cards, signatures and digital kits",
  },
  pt: {
    studio: "Estúdio", talk: "Vamos falar", loading: "Carregando estúdio",
    overline: "Estúdio digital · México", title: "Web design", accent: "sob medida.",
    intro: "Sou o Bryan. Crio e desenvolvo sites, lojas virtuais e software para empresas no México.",
    quote: "Fazer orçamento", quoteShort: "Orçamento", drag: "Toque ou deslize para mudar",
    brands: "Marcas com as quais trabalhei", more: "Cartões, assinaturas e kits digitais",
  },
  de: {
    studio: "Studio", talk: "Kontakt", loading: "Studio lädt",
    overline: "Digitalstudio · Mexiko", title: "Webdesign", accent: "nach Maß.",
    intro: "Ich bin Bryan. Ich gestalte und entwickle Websites, Onlineshops und Software für Unternehmen in Mexiko.",
    quote: "Preis berechnen", quoteShort: "Anfragen", drag: "Tippen oder wischen zum Wechseln",
    brands: "Marken, mit denen ich arbeite", more: "Karten, Signaturen und digitale Pakete",
  },
  fr: {
    studio: "Studio", talk: "Parlons-en", loading: "Chargement du studio",
    overline: "Studio numérique · Mexique", title: "Design web", accent: "sur mesure.",
    intro: "Je suis Bryan. Je crée des sites web, des boutiques en ligne et des logiciels pour les entreprises au Mexique.",
    quote: "Obtenir un devis", quoteShort: "Devis", drag: "Touchez ou glissez pour changer",
    brands: "Marques avec lesquelles j’ai travaillé", more: "Cartes, signatures et kits numériques",
  },
  ja: {
    studio: "スタジオ", talk: "相談する", loading: "読み込み中",
    overline: "デジタルスタジオ · メキシコ", title: "あなた専用の", accent: "ウェブ制作。",
    intro: "ブライアンです。メキシコの企業向けにウェブサイトやネットショップ、業務ソフトを設計・開発しています。",
    quote: "見積もり", quoteShort: "見積もり", drag: "タップまたはスワイプで切替",
    brands: "これまでに携わったブランド", more: "名刺、メール署名、デジタルキット",
  },
  zh: {
    studio: "工作室", talk: "聊一聊", loading: "正在加载工作室",
    overline: "数字工作室 · 墨西哥", title: "网站设计", accent: "为你定制。",
    intro: "我是 Bryan，为墨西哥企业设计和开发网站、网上商店和定制软件。",
    quote: "获取报价", quoteShort: "报价", drag: "轻点或滑动切换",
    brands: "我合作过的品牌", more: "名片、邮件签名和数字套件",
  },
};
