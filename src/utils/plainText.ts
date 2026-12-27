/** Bỏ dấu và chữ hoa để tìm "duyet" vẫn ra "Duyệt". */
export const plainText = (value: string) =>
    value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd');
