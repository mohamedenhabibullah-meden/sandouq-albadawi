"use strict";
/* الثوابت العامة للتطبيق */
const A = 1000, C = "أوقية قديمة";
const MN = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const RN = { admin:"مسؤول النظام", execution:"اللجنة التنفيذية", conditions:"لجنة معرفة الأحوال", external:"لجنة الشؤون الخارجية", member:"عضو" };

/* رابط Google Apps Script الخاص بتخزين البيانات */
const API_URL = "https://script.google.com/macros/s/AKfycbwcZZQUZdDbrky-D86MdXG9Nwcl9goanOZFDSQwNSIYFjAANqG0wUotvHQh67Gt5m12hg/exec";

const WA_GROUP = "https://chat.whatsapp.com/JpNBdhARdOp8rBaBHCWzZW?s=sh&p=a&iam=2";
const YEARS = []; for (let i = 2024; i <= 2040; i++) YEARS.push(i);
