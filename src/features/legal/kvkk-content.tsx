import type { Locale } from '@/config/app';
import { Link } from '@/i18n/navigation';
import { Mail } from './legal-page';

/** KVKK (Law No. 6698) disclosure. The binding text is Turkish; /kvkk in English shows it with a short note. */
export function KvkkContent({ locale }: { locale: Locale }) {
  return (
    <>
      {locale !== 'tr' && (
        <p>
          This is the disclosure required by Turkey’s Personal Data Protection Law (KVKK). The binding version is in Turkish
          below. For an English overview, see the <Link href="/privacy">Privacy Policy</Link>.
        </p>
      )}
      <div lang="tr">
        <p>
          6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca, Aura GlowUp mobil uygulamasının ve web sitesinin veri
          sorumlusu olarak kişisel verilerinizi aşağıda açıklanan şekilde işliyoruz. İletişim: <Mail />
        </p>

        <h2>1. İşlenen kişisel veriler</h2>
        <ul>
          <li>
            <b>Görsel veri:</b> Yüklediğiniz selfie ve bundan üretilen görseller.
          </li>
          <li>
            <b>İşlem güvenliği verisi:</b> Rastgele oluşturulan cihaz kimliği, teknik kayıtlar ve web sitesindeki zorunlu çerezler.
          </li>
          <li>
            <b>Müşteri işlem verisi:</b> Abonelik ve satın alma durumu.
          </li>
          <li>
            <b>İletişim verisi:</b> Web sitesinde verirseniz e-posta adresiniz.
          </li>
        </ul>

        <h2>2. İşleme amaçları</h2>
        <p>
          Talep ettiğiniz yapay zekâ analizi ve simülasyonun üretilmesi; ücretsiz kullanım hakkı ve aboneliğin yönetilmesi; içerik
          güvenliği denetimi (18 yaş altı ve uygunsuz içerik kontrolü); talep ettiğiniz iletilerin gönderilmesi; hizmetin
          güvenliğinin sağlanması.
        </p>

        <h2>3. Hukuki sebepler</h2>
        <p>
          KVKK m.5/2-c (sözleşmenin kurulması ve ifası) ve m.5/2-f (meşru menfaat). Analiz ve pazarlama çerezleri ile pazarlama
          iletileri için açık rızanız (m.5/1) alınır. Yüz görüntüsü yalnızca talep ettiğiniz analiz, görünüm veya simülasyonu üretmek ve
          güvenlik kontrolleri için işlenir. Kimlik tespiti veya biyometrik doğrulama amacıyla kullanılmaz. Ayrıntılar için{' '}
          <Link href="/privacy#face-data">Gizlilik Politikası, 4. bölüm</Link>.
        </p>

        <h2>4. Aktarım</h2>
        <p>
          Veriler, hizmetin sunulması amacıyla yurt dışında bulunan hizmet sağlayıcılara aktarılabilir: Vercel (barındırma),
          Supabase (depolama), fal.ai ve Google (görsel üretimi ve denetim), RevenueCat, Apple ve Google (abonelik). Aktarım KVKK
          m.9 hükümlerine uygun olarak yapılır.
        </p>

        <h2>5. Toplama yöntemi</h2>
        <p>Veriler, uygulama ve web sitesi üzerinden fotoğraf yüklemeniz ve hizmeti kullanmanız sırasında elektronik ortamda toplanır.</p>

        <h2>6. Haklarınız (KVKK m.11)</h2>
        <p>
          Kişisel verinizin işlenip işlenmediğini öğrenme, bilgi talep etme, işleme amacını öğrenme, aktarıldığı üçüncü kişileri
          bilme, eksik veya yanlış işlenmişse düzeltilmesini, silinmesini veya yok edilmesini isteme, otomatik sistemlerle analiz
          sonucu aleyhinize bir sonuca itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz. Başvurularınızı{' '}
          <Mail /> adresine iletebilirsiniz. Başvurular en geç 30 gün içinde yanıtlanır.
        </p>
        <p>
          Ayrıntılar için: <Link href="/privacy">Gizlilik Politikası</Link>
        </p>
      </div>
    </>
  );
}
