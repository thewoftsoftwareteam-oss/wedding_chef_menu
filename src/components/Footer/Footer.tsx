import type { ShopInfo } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import styles from './Footer.module.css';

type FooterProps = {
  shopInfo: ShopInfo;
  extraBottomSpace?: boolean;
};

function toTelHref(phone: string): string {
  return `tel:${phone.replace(/\s+/g, '')}`;
}

export function Footer({ shopInfo, extraBottomSpace = false }: FooterProps) {
  return (
    <footer className={`${styles.footer} ${extraBottomSpace ? styles.footerWithFloatingSpace : ''}`}>
      <div className={styles.inner}>
        <div className={styles.grid}>
          <section className={styles.section} aria-labelledby="footer-contact-heading">
            <h2 id="footer-contact-heading" className={styles.heading}>
              ព័ត៌មានទំនាក់ទំនង
            </h2>
            <p className={styles.owner}>
              <span className={styles.label}>អ្នកទទួលបន្ទុក៖</span> {shopInfo.ownerName}
            </p>
            <div className={styles.phones}>
              <span className={styles.label}>លេខទូរស័ព្ទ៖</span>
              <ul className={styles.phoneList}>
                {shopInfo.phones.map((phone) => (
                  <li key={phone}>
                    <a className={styles.phoneLink} href={toTelHref(phone)}>
                      {phone}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <ul className={styles.addressList}>
              {shopInfo.addresses.map((address, index) => (
                <li key={address} className={styles.addressItem}>
                  <span className={styles.label}>អាសយដ្ឋានទី{toKhmerDigits(index + 1)}៖</span>{' '}
                  {address}
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.section} aria-labelledby="footer-services-heading">
            <h2 id="footer-services-heading" className={styles.heading}>
              សេវាកម្ម និងការកុម្ម៉ង់
            </h2>
            <ul className={styles.noteList}>
              {shopInfo.serviceNotes.map((note) => (
                <li key={note} className={styles.noteItem}>
                  {note}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </footer>
  );
}
