import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "الأسئلة الشائعة" };

const FAQS: { q: string; a: string }[] = [
  {
    q: "كيف أنشئ حسابًا على المنصة؟",
    a: "اضغط «إنشاء حساب» أعلى الصفحة، واكتب اسمك واسم المستخدم ورقم التليفون (والبريد اختياريًا) وكلمة سر من 10 أحرف على الأقل. بعدها ادخل باسم المستخدم أو برقم التليفون.",
  },
  {
    q: "نسيت كلمة السر — ماذا أفعل؟",
    a: "من صفحة الدخول اضغط «نسيت كلمة السر؟» واكتب اسم المستخدم ورقم التليفون المسجَّل. يصل الطلب إلى المهندس فيعيد تعيين كلمة السر ويبلغك بها. إن كنت مسجَّل الدخول يمكنك تغيير كلمة السر مباشرة من لوحة الطالب ← كلمة السر.",
  },
  {
    q: "ماذا يشمل الاشتراك؟",
    a: "كل باقة تحدد مدتها وسعرها والدروس والاختبارات المفتوحة بها. لكل درس صلاحيتان: الشرح (المكتوب والتفاعلي المسموع) واختبار «اختبر نفسك». راجع صفحة الاشتراكات لمعرفة تفاصيل كل باقة.",
  },
  {
    q: "كيف أشترك وأدفع؟",
    a: "سجّل الدخول، ثم من صفحة الاشتراكات اضغط «اطلب الاشتراك» في الباقة المناسبة، واكتب طريقة الدفع وملاحظة وأرفق صورة إثبات الدفع إن أمكن. بعد موافقة المهندس تُفتح الدروس على حسابك فورًا حتى نهاية المدة.",
  },
  {
    q: "هل تُحفظ نتائج اختباراتي؟",
    a: "نعم. عند إكمال الأسئلة الموضوعية في «اختبر نفسك» تُحفظ النتيجة تلقائيًا في حسابك، وتظهر أفضل نتيجة وعدد المحاولات في صفحة الدرس، وكل النتائج في لوحة الطالب. وكذلك الاختبار الشامل بمؤقّت.",
  },
  {
    q: "هل أستكمل الشرح التفاعلي من حيث توقفت؟",
    a: "نعم، إن كنت مسجَّل الدخول. يحفظ التطبيق آخر صفحة وصلت إليها في كل درس ويعيدك إليها عند العودة.",
  },
  {
    q: "هل تعمل المنصة على الموبايل؟",
    a: "نعم، التصميم متجاوب مع كل المقاسات، ويمكنك تثبيت المنصة كتطبيق على شاشة هاتفك من قائمة المتصفح («إضافة إلى الشاشة الرئيسية»).",
  },
  {
    q: "لماذا يظهر درس مغلق؟",
    a: "عند تفعيل النظام المدفوع، تكون الدروس والاختبارات المجانية فقط متاحة للجميع، وما عداها يحتاج اشتراكًا نشطًا يشمل الدرس أو اختباره. تظهر الدروس المفتوحة لك في لوحة الطالب.",
  },
  {
    q: "أين كتاب الوزارة؟",
    a: "روابط مكتبة البكالوريا المصرية وكتاب البرمجة والذكاء الاصطناعي (الجزءان) موجودة في أسفل كل صفحة وفي صفحة «عن المنصة».",
  },
];

const CONTACT = SITE.teacher;

export default function FaqPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-6">
        <span className="text-xs font-extrabold text-gold">مساعدة</span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy">الأسئلة الشائعة</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          إجابات سريعة عن الحساب والاشتراك والاختبارات. لم تجد سؤالك؟ تواصل مع المهندس مباشرة.
        </p>
      </header>

      <div className="space-y-3">
        {FAQS.map((f, i) => (
          <details key={i} className="card group p-4 sm:p-5">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3 font-extrabold leading-8 text-navy marker:hidden">
              <span>{f.q}</span>
              <span className="mt-0.5 shrink-0 text-lg leading-none text-gold group-open:hidden">+</span>
              <span className="mt-0.5 hidden shrink-0 text-lg leading-none text-gold group-open:inline">−</span>
            </summary>
            <p className="mt-2 text-sm leading-8 text-ink">{f.a}</p>
          </details>
        ))}
      </div>

      <section className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-navy p-6 text-white">
        <div>
          <h2 className="text-base font-extrabold">لم تجد إجابتك؟</h2>
          <p className="mt-1 text-xs text-slate-300">تواصل مع المهندس مباشرة أو اقرأ صفحة «عن المنصة».</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <a href={`tel:${CONTACT.phones[0]}`} dir="ltr" className="rounded-xl bg-gold px-4 py-2 font-extrabold text-navy">
            {CONTACT.phones[0]}
          </a>
          <Link href="/about" className="rounded-xl border border-white/25 px-4 py-2 font-bold hover:bg-white/10">
            عن المنصة
          </Link>
        </div>
      </section>
    </main>
  );
}
