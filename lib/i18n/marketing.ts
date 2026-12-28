import type { Locale } from "./locales";

type Copy = [settings: string, explanation: string, privacy: string, reject: string,
  accept: string, withdraw: string, keep: string, unavailable: string, close: string];

export const marketingCopy: Record<Locale, Copy> = {
  es: ["Marketing con Meta", "Con tu permiso, el píxel de Meta mide visitas, clics de contacto y solicitudes de cotización para evaluar y personalizar anuncios.", "Privacidad", "Rechazar", "Aceptar", "Retirar permiso", "Mantener permiso", "La medición está desactivada en este navegador.", "Cerrar"],
  en: ["Marketing with Meta", "With your permission, the Meta Pixel measures visits, contact clicks and quote requests to evaluate and personalize ads.", "Privacy", "Decline", "Accept", "Withdraw consent", "Keep consent", "Measurement is off in this browser.", "Close"],
  pt: ["Marketing com a Meta", "Com sua permissão, o Pixel da Meta mede visitas, cliques de contato e pedidos de orçamento para avaliar e personalizar anúncios.", "Privacidade", "Recusar", "Aceitar", "Retirar permissão", "Manter permissão", "A medição está desativada neste navegador.", "Fechar"],
  de: ["Marketing mit Meta", "Mit deiner Zustimmung misst das Meta-Pixel Besuche, Kontaktklicks und Angebotsanfragen, um Anzeigen auszuwerten und zu personalisieren.", "Datenschutz", "Ablehnen", "Akzeptieren", "Widerrufen", "Beibehalten", "Die Messung ist in diesem Browser deaktiviert.", "Schließen"],
  fr: ["Marketing avec Meta", "Avec votre accord, le pixel Meta mesure les visites, les clics de contact et les demandes de devis pour évaluer et personnaliser les publicités.", "Confidentialité", "Refuser", "Accepter", "Retirer mon accord", "Conserver mon accord", "La mesure est désactivée dans ce navigateur.", "Fermer"],
  ja: ["Metaの広告設定", "同意すると、Metaピクセルが訪問、連絡先のクリック、見積依頼を測定し、広告の評価とパーソナライズに利用します。", "プライバシー", "拒否する", "同意する", "同意を撤回", "同意を維持", "このブラウザでは測定が無効です。", "閉じる"],
  zh: ["Meta 营销设置", "经你同意，Meta 像素会统计访问、联系方式点击和报价申请，用于评估广告效果及个性化广告。", "隐私政策", "拒绝", "接受", "撤回同意", "保留同意", "此浏览器已停用衡量功能。", "关闭"],
};
