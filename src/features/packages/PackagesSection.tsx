import { useCallback, useMemo, useState } from 'react';
import { PackageCard } from '../../components/PackageCard/PackageCard';
import { PackageDialog } from '../../components/PackageDialog/PackageDialog';
import type { Category, Dish, WeddingPackage } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import { useDialogReturnFocus } from '../../utils/useDialogReturnFocus';
import {
  resolvePublishedPackages,
  type ResolvedWeddingPackage,
} from './resolvePackages';
import styles from './PackagesSection.module.css';

type PackagesSectionProps = {
  categories: readonly Category[];
  dishes: readonly Dish[];
  packages: readonly WeddingPackage[];
  fallbackImage?: string;
  selectedPackageIds?: ReadonlySet<string>;
  onTogglePackage?: (packageId: string) => void;
};

export function PackagesSection({
  categories,
  dishes,
  packages,
  fallbackImage = '/images/fallback.webp',
  selectedPackageIds,
  onTogglePackage,
}: PackagesSectionProps) {
  const [selectionAnnouncement, setSelectionAnnouncement] = useState('');
  const {
    selectedItem: selectedPackage,
    open: handleOpenDetail,
    close: handleCloseDetail,
  } = useDialogReturnFocus<ResolvedWeddingPackage>();

  const resolvedPackages = useMemo(
    () => resolvePublishedPackages(packages, dishes),
    [packages, dishes],
  );

  const packageById = useMemo(
    () => new Map(resolvedPackages.map((pkg) => [pkg.id, pkg])),
    [resolvedPackages],
  );

  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const handleToggleSelect = useCallback(
    (packageId: string) => {
      if (!onTogglePackage) {
        return;
      }
      const pkg = packageById.get(packageId);
      const willSelect = !selectedPackageIds?.has(packageId);
      onTogglePackage(packageId);
      if (pkg) {
        setSelectionAnnouncement(
          willSelect
            ? `បានរើស ${pkg.name} ដាក់ក្នុងកន្ត្រក`
            : `បានដក ${pkg.name} ចេញពីកន្ត្រក`,
        );
      }
    },
    [onTogglePackage, packageById, selectedPackageIds],
  );

  return (
    <section className={styles.section} aria-labelledby="packages-section-heading">
      <div className={styles.headerRow}>
        <h2 id="packages-section-heading" className={styles.heading}>
          កញ្ចប់ម្ហូបរោងការ
        </h2>
        <p className={styles.count}>{toKhmerDigits(resolvedPackages.length)} កញ្ចប់</p>
      </div>

      <p className={styles.srOnly} aria-live="polite">
        {selectionAnnouncement}
      </p>

      <div className={styles.mobileHelpers}>
        {resolvedPackages.length > 1 ? (
          <p className={styles.swipeHint}>អូសឆ្វេង/ស្ដាំ ដើម្បីមើលកញ្ចប់ផ្សេងទៀត</p>
        ) : null}
        <a className={styles.jumpLink} href="#menu-section-heading">
          ទៅស្វែងរកមុខម្ហូប ↓
        </a>
      </div>

      {resolvedPackages.length === 0 ? (
        <div className={styles.emptyState} role="status">
          <p className={styles.emptyText}>មិនទាន់មានកញ្ចប់ម្ហូបសម្រាប់បង្ហាញ</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {resolvedPackages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              fallbackImage={fallbackImage}
              isSelected={selectedPackageIds?.has(pkg.id) ?? false}
              onToggleSelect={onTogglePackage ? handleToggleSelect : undefined}
              onOpenDetail={handleOpenDetail}
            />
          ))}
        </div>
      )}

      <PackageDialog
        pkg={selectedPackage}
        categoryNameById={categoryNameById}
        fallbackImage={fallbackImage}
        isSelected={selectedPackage ? selectedPackageIds?.has(selectedPackage.id) ?? false : false}
        onToggleSelect={onTogglePackage ? handleToggleSelect : undefined}
        onClose={handleCloseDetail}
      />
    </section>
  );
}
