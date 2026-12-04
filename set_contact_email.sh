#!/bin/sh
# يضع بريد التطبيق المخصص في صفحة التواصل قبل النشر.
# الاستخدام: sh set_contact_email.sh athkari.example@gmail.com
set -e
case "$1" in *@*.*) ;; *) echo "بريد غير صالح: $1" >&2; exit 1;; esac
sed -i.bak "s/{{CONTACT_EMAIL}}/$1/g" contact.html && rm -f contact.html.bak
grep -q "{{CONTACT_EMAIL}}" contact.html && { echo "لم يُستبدل كل شيء" >&2; exit 1; }
echo "تم: $1"
