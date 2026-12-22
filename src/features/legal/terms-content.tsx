import type { Locale } from '@/config/app';
import { Link } from '@/i18n/navigation';
import { Mail } from './legal-page';

const APPLE_EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

/** Terms of use for the app and this website. The subscription terms follow App Store guideline 3.1.2. */
export function TermsContent({ locale }: { locale: Locale }) {
  return locale === 'tr' ? <TermsTr /> : <TermsEn />;
}

function TermsTr() {
  return (
    <>
      <p>
        Aura GlowUp mobil uygulamasını ve bu web sitesini (birlikte “Hizmet”) kullanarak bu koşulları kabul etmiş olursunuz. iOS
        uygulaması için bu koşullara ek olarak <a href={APPLE_EULA}>Apple Standart Lisans Sözleşmesi (EULA)</a> geçerlidir.
      </p>

      <h2>1. Hizmet</h2>
      <p>
        Hizmet, yüklediğiniz selfie üzerinde yapay zekâ ile yüz analizi, makyaj/glow görünümleri ve cerrahi ya da cerrahi olmayan
        estetik işlemlerin görsel simülasyonunu üretir.
      </p>

      <h2>2. Tıbbi tavsiye değildir</h2>
      <p>
        Tüm görseller ve öneriler yalnızca illüstrasyon amaçlı, yapay zekâ ile üretilmiş simülasyonlardır. Gerçek bir işlem
        sonucunu göstermez, herhangi bir sonucu garanti etmez ve tıbbi tavsiye değildir. Herhangi bir işlemden önce yetkili bir
        hekime danışın.
      </p>

      <h2>3. Uygunluk ve içerik</h2>
      <p>
        Hizmeti kullanmak için 18 yaşında veya daha büyük olmalısınız. Yalnızca kendi fotoğrafınızı ya da açık izni olan birinin
        fotoğrafını yükleyebilirsiniz. Başkasının, ünlülerin veya reşit olmayanların fotoğraflarını yüklemek yasaktır. Bu tür
        içerikler reddedilir.
      </p>

      <h2>4. Ücretsiz kullanım ve abonelik</h2>
      <ul>
        <li>Abone olmayan kullanıcılar bir adet ücretsiz yapay zekâ işlemi yapabilir. Ücretsiz bir simülasyonda tek işlem seçilebilir.</li>
        <li>Aura GlowUp Premium otomatik yenilenen abonelik olarak sunulur (ör. haftalık ve aylık). Fiyatlar satın almadan önce gösterilir.</li>
        <li>Uygulama içi satın almalarda ödeme, satın alma onayıyla Apple Kimliği veya Google Play hesabınızdan alınır.</li>
        <li>
          Abonelik, dönem bitiminden en az 24 saat önce iptal edilmezse aynı süre ve fiyatla otomatik olarak yenilenir. Yenileme
          ücreti dönem bitimine 24 saat kala hesabınızdan alınır.
        </li>
        <li>
          Aboneliğinizi iPhone’da <b>Ayarlar › [adınız] › Abonelikler</b>, Android’de <b>Google Play › Ödemeler ve abonelikler</b>{' '}
          bölümünden yönetebilir veya iptal edebilirsiniz.
        </li>
        <li>Ücretsiz deneme sunuluyorsa, deneme süresinin kullanılmayan kısmı abonelik satın alındığında geçersiz olur.</li>
        <li>
          İadeler mağazanın politikalarına tabidir (Apple: <a href="https://reportaproblem.apple.com">reportaproblem.apple.com</a>).
        </li>
      </ul>

      <h2>5. Fikri mülkiyet</h2>
      <p>
        Yüklediğiniz fotoğrafların hakları sizde kalır. Bize yalnızca Hizmeti sunmak için bunları işleme izni verirsiniz. Hizmet ve
        içerikleri bize aittir.
      </p>

      <h2>6. Sorumluluğun sınırlandırılması</h2>
      <p>
        Hizmet “olduğu gibi” sunulur. Yürürlükteki yasaların izin verdiği ölçüde, simülasyonlara dayanarak alınan kararlardan
        sorumlu değiliz.
      </p>

      <h2>7. Değişiklikler ve iletişim</h2>
      <p>
        Bu koşulları güncelleyebiliriz. İletişim: <Mail /> · Gizlilik: <Link href="/privacy">Gizlilik Politikası</Link>
      </p>
    </>
  );
}

function TermsEn() {
  return (
    <>
      <p>
        By using the Aura GlowUp mobile app and this website (together, the “Service”) you agree to these terms. For the iOS app,
        the <a href={APPLE_EULA}>Apple Standard License Agreement (EULA)</a> also applies.
      </p>

      <h2>1. The service</h2>
      <p>
        The Service uses AI on the selfie you upload to produce a face analysis, makeup/glow looks and visual simulations of
        surgical and non-surgical aesthetic procedures.
      </p>

      <h2>2. Not medical advice</h2>
      <p>
        All images and suggestions are AI-generated simulations for illustration only. They do not show a real procedure result,
        do not guarantee any outcome and are not medical advice. Consult a certified physician before any procedure.
      </p>

      <h2>3. Eligibility and content</h2>
      <p>
        You must be 18 or older to use the Service. Only upload photos of yourself, or of someone who has given explicit consent.
        Uploading photos of other people, public figures or minors is not allowed, and such content is rejected.
      </p>

      <h2>4. Free use and subscriptions</h2>
      <ul>
        <li>Non-subscribers get one free AI action. A free simulation can include one procedure.</li>
        <li>Aura GlowUp Premium is offered as auto-renewing subscriptions (e.g. weekly and monthly). Prices are shown before purchase.</li>
        <li>For in-app purchases, payment is charged to your Apple ID or Google Play account at confirmation of purchase.</li>
        <li>
          Subscriptions renew automatically for the same period and price unless canceled at least 24 hours before the end of the
          current period. Your account is charged for renewal within 24 hours before the period ends.
        </li>
        <li>
          Manage or cancel your subscription in <b>Settings › [your name] › Subscriptions</b> on iPhone, or in{' '}
          <b>Google Play › Payments &amp; subscriptions</b> on Android.
        </li>
        <li>If a free trial is offered, any unused part of it is forfeited when you purchase a subscription.</li>
        <li>
          Refunds follow the store’s policies (Apple: <a href="https://reportaproblem.apple.com">reportaproblem.apple.com</a>).
        </li>
      </ul>

      <h2>5. Intellectual property</h2>
      <p>
        You keep the rights to the photos you upload. You give us permission to process them only to run the Service. The Service
        and its content belong to us.
      </p>

      <h2>6. Limitation of liability</h2>
      <p>
        The Service is provided “as is”. To the extent permitted by law, we are not liable for decisions made based on the
        simulations.
      </p>

      <h2>7. Changes and contact</h2>
      <p>
        We may update these terms. Contact: <Mail /> · Privacy: <Link href="/privacy">Privacy Policy</Link>
      </p>
    </>
  );
}
