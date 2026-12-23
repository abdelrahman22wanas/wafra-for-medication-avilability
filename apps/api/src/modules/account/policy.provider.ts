import { Injectable, NotFoundException } from '@nestjs/common';

export const POLICY_TYPES = ['privacy', 'terms', 'location'] as const;
export type PolicyType = (typeof POLICY_TYPES)[number];
type Lang = 'ar' | 'en';

export interface Policy {
  title: string;
  updated: string;
  sections: { heading: string; body: string }[];
}

const POLICIES: Record<PolicyType, Record<Lang, Policy>> = {
  privacy: {
    en: {
      title: 'Privacy policy',
      updated: '2026-12-23',
      sections: [
        { heading: 'What we keep', body: 'Your name and username, your mobile number, your account type, your language and theme, and what you save, follow or reserve. Pharmacies also give their name, license number, address and location.' },
        { heading: 'What we never share', body: 'Pharmacies never see your name, username or phone number. When you reserve a medicine, they see only a pickup code. Reports you send are anonymous. The insights our team reads only show totals, never a person.' },
        { heading: 'Deleting your account', body: 'Settings → Delete my account removes your account and your personal data at once. This cannot be undone.' },
      ],
    },
    ar: {
      title: 'سياسة الخصوصية',
      updated: '2026-12-23',
      sections: [
        { heading: 'ما الذي نحتفظ به', body: 'اسمك واسم المستخدم ورقم هاتفك ونوع حسابك ولغتك ومظهر التطبيق وما تحفظه أو تتابعه أو تحجزه. وتقدم الصيدليات اسمها ورقم الترخيص والعنوان والموقع.' },
        { heading: 'ما لا نشاركه أبدًا', body: 'لا ترى الصيدليات اسمك ولا اسم المستخدم ولا رقم هاتفك أبدًا. وعندما تحجز دواءً ترى رمز الاستلام فقط. البلاغات التي ترسلها مجهولة الهوية. ولا تعرض المؤشرات التي يراها فريقنا إلا أرقامًا إجمالية.' },
        { heading: 'حذف حسابك', body: 'الإعدادات ← حذف حسابي يحذف حسابك وبياناتك الشخصية فورًا، ولا يمكن التراجع عن ذلك.' },
      ],
    },
  },
  terms: {
    en: {
      title: 'Terms of use',
      updated: '2026-12-23',
      sections: [
        { heading: 'Information, not medical advice', body: 'Wafra shows what pharmacies report about their stock. Always confirm with your pharmacist before taking or switching a medicine.' },
        { heading: 'Pharmacies', body: 'A pharmacy must hold a valid license and is visible only after the Wafra team approves it. Pharmacies keep their stock status up to date.' },
        { heading: 'Fair ranking', body: 'Results are ranked by freshness, distance, opening hours and reliability. No pharmacy can pay to rank higher.' },
      ],
    },
    ar: {
      title: 'شروط الاستخدام',
      updated: '2026-12-23',
      sections: [
        { heading: 'معلومات وليست نصيحة طبية', body: 'يعرض وفرة ما تبلغ به الصيدليات عن مخزونها. استشر الصيدلي دائمًا قبل تناول دواء أو استبداله.' },
        { heading: 'الصيدليات', body: 'يجب أن تحمل الصيدلية ترخيصًا ساريًا، ولا تظهر إلا بعد موافقة فريق وفرة. وتحافظ الصيدليات على تحديث حالة المخزون.' },
        { heading: 'ترتيب عادل', body: 'تُرتب النتائج حسب حداثة التحديث والمسافة ومواعيد العمل والموثوقية. لا يمكن لأي صيدلية الدفع لتظهر أعلى.' },
      ],
    },
  },
  location: {
    en: {
      title: 'Why we ask for your location',
      updated: '2026-12-19',
      sections: [
        { heading: 'To find the nearest pharmacy', body: 'Your location is used on your phone to sort pharmacies by distance. It is not stored on our servers.' },
        { heading: 'You can say no', body: 'Without location, pick your area by hand and results are sorted from there.' },
      ],
    },
    ar: {
      title: 'لماذا نطلب موقعك',
      updated: '2026-12-19',
      sections: [
        { heading: 'لإيجاد أقرب صيدلية', body: 'يُستخدم موقعك على هاتفك لترتيب الصيدليات حسب المسافة، ولا يُحفظ على خوادمنا.' },
        { heading: 'يمكنك الرفض', body: 'بدون الموقع، اختر منطقتك يدويًا وستُرتب النتائج منها.' },
      ],
    },
  },
};

/** PolicyProvider from PM2 S1: privacy, terms and location notices in Arabic and English. */
@Injectable()
export class PolicyProvider {
  get(type: string, lang: string | undefined): Policy & { type: PolicyType; lang: Lang } {
    if (!(POLICY_TYPES as readonly string[]).includes(type)) {
      throw new NotFoundException({ code: 'NO_SUCH_POLICY', message: `Unknown policy "${type}".` });
    }
    const l: Lang = lang === 'en' ? 'en' : 'ar';
    return { type: type as PolicyType, lang: l, ...POLICIES[type as PolicyType][l] };
  }
}
