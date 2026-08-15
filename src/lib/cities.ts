/**
 * قائمة مدن محلية للبحث — بديل عن إدخال الإحداثيات يدوياً.
 *
 * محلية بالكامل ومدمجة مع التطبيق: لا استعلام شبكة، ولا يغادر ما يكتبه
 * المستخدم جهازه. الإحداثيات تقريبية لمركز المدينة، وهي دقّة تكفي
 * لحساب المواقيت (فرق دقيقة واحدة يحتاج نحو ٢٥ كيلومتراً شرقاً أو غرباً).
 */

export interface City {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  /** أسماء بديلة يبحث بها الناس — لاتينية أو تسميات شائعة */
  aliases?: string[];
}

export const CITIES: City[] = [
  // ── الحرمان أوّلاً
  { name: 'مكة المكرّمة', country: 'السعودية', latitude: 21.4225, longitude: 39.8262, aliases: ['makkah', 'mecca', 'مكه'] },
  { name: 'المدينة المنوّرة', country: 'السعودية', latitude: 24.4686, longitude: 39.6142, aliases: ['madinah', 'medina', 'المدينه'] },

  // ── السعودية
  { name: 'الرياض', country: 'السعودية', latitude: 24.7136, longitude: 46.6753, aliases: ['riyadh'] },
  { name: 'جدّة', country: 'السعودية', latitude: 21.4858, longitude: 39.1925, aliases: ['jeddah', 'jedda', 'جدة'] },
  { name: 'الدمّام', country: 'السعودية', latitude: 26.3927, longitude: 49.9777, aliases: ['dammam', 'الدمام'] },
  { name: 'أبها', country: 'السعودية', latitude: 18.2164, longitude: 42.5053, aliases: ['abha'] },
  { name: 'تبوك', country: 'السعودية', latitude: 28.3835, longitude: 36.5662, aliases: ['tabuk'] },
  { name: 'بريدة', country: 'السعودية', latitude: 26.3260, longitude: 43.9750, aliases: ['buraydah'] },

  // ── الخليج
  { name: 'الكويت', country: 'الكويت', latitude: 29.3759, longitude: 47.9774, aliases: ['kuwait'] },
  { name: 'الدوحة', country: 'قطر', latitude: 25.2854, longitude: 51.5310, aliases: ['doha'] },
  { name: 'المنامة', country: 'البحرين', latitude: 26.2285, longitude: 50.5860, aliases: ['manama'] },
  { name: 'مسقط', country: 'عُمان', latitude: 23.5880, longitude: 58.3829, aliases: ['muscat'] },
  { name: 'دبي', country: 'الإمارات', latitude: 25.2048, longitude: 55.2708, aliases: ['dubai'] },
  { name: 'أبو ظبي', country: 'الإمارات', latitude: 24.4539, longitude: 54.3773, aliases: ['abu dhabi', 'ابوظبي', 'أبوظبي'] },
  { name: 'الشارقة', country: 'الإمارات', latitude: 25.3463, longitude: 55.4209, aliases: ['sharjah'] },

  // ── بلاد الشام والعراق
  { name: 'عمّان', country: 'الأردن', latitude: 31.9454, longitude: 35.9284, aliases: ['amman', 'عمان'] },
  { name: 'القدس', country: 'فلسطين', latitude: 31.7683, longitude: 35.2137, aliases: ['jerusalem', 'quds'] },
  { name: 'غزّة', country: 'فلسطين', latitude: 31.5017, longitude: 34.4668, aliases: ['gaza', 'غزة'] },
  { name: 'دمشق', country: 'سوريا', latitude: 33.5138, longitude: 36.2765, aliases: ['damascus'] },
  { name: 'حلب', country: 'سوريا', latitude: 36.2021, longitude: 37.1343, aliases: ['aleppo'] },
  { name: 'بيروت', country: 'لبنان', latitude: 33.8938, longitude: 35.5018, aliases: ['beirut'] },
  { name: 'بغداد', country: 'العراق', latitude: 33.3152, longitude: 44.3661, aliases: ['baghdad'] },
  { name: 'البصرة', country: 'العراق', latitude: 30.5081, longitude: 47.7835, aliases: ['basra'] },
  { name: 'أربيل', country: 'العراق', latitude: 36.1911, longitude: 44.0092, aliases: ['erbil'] },

  // ── مصر وشمال أفريقيا
  { name: 'القاهرة', country: 'مصر', latitude: 30.0444, longitude: 31.2357, aliases: ['cairo'] },
  { name: 'الإسكندرية', country: 'مصر', latitude: 31.2001, longitude: 29.9187, aliases: ['alexandria', 'الاسكندرية'] },
  { name: 'الجيزة', country: 'مصر', latitude: 30.0131, longitude: 31.2089, aliases: ['giza'] },
  { name: 'أسوان', country: 'مصر', latitude: 24.0889, longitude: 32.8998, aliases: ['aswan'] },
  { name: 'الخرطوم', country: 'السودان', latitude: 15.5007, longitude: 32.5599, aliases: ['khartoum'] },
  { name: 'طرابلس', country: 'ليبيا', latitude: 32.8872, longitude: 13.1913, aliases: ['tripoli'] },
  { name: 'بنغازي', country: 'ليبيا', latitude: 32.1167, longitude: 20.0667, aliases: ['benghazi'] },
  { name: 'تونس', country: 'تونس', latitude: 36.8065, longitude: 10.1815, aliases: ['tunis'] },
  { name: 'الجزائر', country: 'الجزائر', latitude: 36.7538, longitude: 3.0588, aliases: ['algiers'] },
  { name: 'وهران', country: 'الجزائر', latitude: 35.6969, longitude: -0.6331, aliases: ['oran'] },
  { name: 'الدار البيضاء', country: 'المغرب', latitude: 33.5731, longitude: -7.5898, aliases: ['casablanca'] },
  { name: 'الرباط', country: 'المغرب', latitude: 34.0209, longitude: -6.8416, aliases: ['rabat'] },
  { name: 'مرّاكش', country: 'المغرب', latitude: 31.6295, longitude: -7.9811, aliases: ['marrakesh', 'مراكش'] },
  { name: 'نواكشوط', country: 'موريتانيا', latitude: 18.0735, longitude: -15.9582, aliases: ['nouakchott'] },

  // ── اليمن والقرن الأفريقي
  { name: 'صنعاء', country: 'اليمن', latitude: 15.3694, longitude: 44.1910, aliases: ['sanaa'] },
  { name: 'عدن', country: 'اليمن', latitude: 12.7855, longitude: 45.0187, aliases: ['aden'] },
  { name: 'مقديشو', country: 'الصومال', latitude: 2.0469, longitude: 45.3182, aliases: ['mogadishu'] },
  { name: 'جيبوتي', country: 'جيبوتي', latitude: 11.5721, longitude: 43.1456, aliases: ['djibouti'] },

  // ── تركيا وإيران وآسيا الوسطى
  { name: 'إسطنبول', country: 'تركيا', latitude: 41.0082, longitude: 28.9784, aliases: ['istanbul', 'اسطنبول'] },
  { name: 'أنقرة', country: 'تركيا', latitude: 39.9334, longitude: 32.8597, aliases: ['ankara'] },
  { name: 'طهران', country: 'إيران', latitude: 35.6892, longitude: 51.3890, aliases: ['tehran'] },
  { name: 'باكو', country: 'أذربيجان', latitude: 40.4093, longitude: 49.8671, aliases: ['baku'] },
  { name: 'طشقند', country: 'أوزبكستان', latitude: 41.2995, longitude: 69.2401, aliases: ['tashkent'] },

  // ── جنوب وشرق آسيا
  { name: 'كراتشي', country: 'باكستان', latitude: 24.8607, longitude: 67.0011, aliases: ['karachi'] },
  { name: 'لاهور', country: 'باكستان', latitude: 31.5204, longitude: 74.3587, aliases: ['lahore'] },
  { name: 'إسلام آباد', country: 'باكستان', latitude: 33.6844, longitude: 73.0479, aliases: ['islamabad'] },
  { name: 'دلهي', country: 'الهند', latitude: 28.6139, longitude: 77.2090, aliases: ['delhi', 'new delhi'] },
  { name: 'مومباي', country: 'الهند', latitude: 19.0760, longitude: 72.8777, aliases: ['mumbai'] },
  { name: 'حيدر آباد', country: 'الهند', latitude: 17.3850, longitude: 78.4867, aliases: ['hyderabad'] },
  { name: 'دكا', country: 'بنغلاديش', latitude: 23.8103, longitude: 90.4125, aliases: ['dhaka'] },
  { name: 'كوالالمبور', country: 'ماليزيا', latitude: 3.1390, longitude: 101.6869, aliases: ['kuala lumpur'] },
  { name: 'جاكرتا', country: 'إندونيسيا', latitude: -6.2088, longitude: 106.8456, aliases: ['jakarta'] },
  { name: 'سنغافورة', country: 'سنغافورة', latitude: 1.3521, longitude: 103.8198, aliases: ['singapore'] },

  // ── أوروبا
  { name: 'لندن', country: 'بريطانيا', latitude: 51.5074, longitude: -0.1278, aliases: ['london'] },
  { name: 'مانشستر', country: 'بريطانيا', latitude: 53.4808, longitude: -2.2426, aliases: ['manchester'] },
  { name: 'برمنغهام', country: 'بريطانيا', latitude: 52.4862, longitude: -1.8904, aliases: ['birmingham'] },
  { name: 'باريس', country: 'فرنسا', latitude: 48.8566, longitude: 2.3522, aliases: ['paris'] },
  { name: 'مرسيليا', country: 'فرنسا', latitude: 43.2965, longitude: 5.3698, aliases: ['marseille'] },
  { name: 'برلين', country: 'ألمانيا', latitude: 52.5200, longitude: 13.4050, aliases: ['berlin'] },
  { name: 'فرانكفورت', country: 'ألمانيا', latitude: 50.1109, longitude: 8.6821, aliases: ['frankfurt'] },
  { name: 'أمستردام', country: 'هولندا', latitude: 52.3676, longitude: 4.9041, aliases: ['amsterdam'] },
  { name: 'بروكسل', country: 'بلجيكا', latitude: 50.8503, longitude: 4.3517, aliases: ['brussels'] },
  { name: 'ستوكهولم', country: 'السويد', latitude: 59.3293, longitude: 18.0686, aliases: ['stockholm'] },
  { name: 'أوسلو', country: 'النرويج', latitude: 59.9139, longitude: 10.7522, aliases: ['oslo'] },
  { name: 'مدريد', country: 'إسبانيا', latitude: 40.4168, longitude: -3.7038, aliases: ['madrid'] },
  { name: 'روما', country: 'إيطاليا', latitude: 41.9028, longitude: 12.4964, aliases: ['rome'] },
  { name: 'موسكو', country: 'روسيا', latitude: 55.7558, longitude: 37.6173, aliases: ['moscow'] },

  // ── الأمريكتان وأستراليا
  { name: 'نيويورك', country: 'أمريكا', latitude: 40.7128, longitude: -74.0060, aliases: ['new york', 'nyc'] },
  { name: 'شيكاغو', country: 'أمريكا', latitude: 41.8781, longitude: -87.6298, aliases: ['chicago'] },
  { name: 'ديترويت', country: 'أمريكا', latitude: 42.3314, longitude: -83.0458, aliases: ['detroit'] },
  { name: 'هيوستن', country: 'أمريكا', latitude: 29.7604, longitude: -95.3698, aliases: ['houston'] },
  { name: 'لوس أنجلوس', country: 'أمريكا', latitude: 34.0522, longitude: -118.2437, aliases: ['los angeles'] },
  { name: 'تورونتو', country: 'كندا', latitude: 43.6532, longitude: -79.3832, aliases: ['toronto'] },
  { name: 'مونتريال', country: 'كندا', latitude: 45.5017, longitude: -73.5673, aliases: ['montreal'] },
  { name: 'سيدني', country: 'أستراليا', latitude: -33.8688, longitude: 151.2093, aliases: ['sydney'] },
  { name: 'ملبورن', country: 'أستراليا', latitude: -37.8136, longitude: 144.9631, aliases: ['melbourne'] },
];

/** مدن تُعرض كأمثلة في شاشة الترحيب قبل أن يكتب المستخدم شيئاً */
const SUGGESTED_NAMES = ['مكة المكرّمة', 'الرياض', 'القاهرة', 'دبي', 'إسطنبول', 'لندن'];

export const SUGGESTED_CITIES: City[] = SUGGESTED_NAMES.map((name) => {
  const city = CITIES.find((c) => c.name === name);
  if (!city) throw new Error(`مدينة مقترحة غير موجودة في القائمة: ${name}`);
  return city;
});

/**
 * يُسقط التشكيل ويوحّد الحروف التي تُكتب بأشكال متعدّدة،
 * ليجد «مكه» و«مكّة» و«مكة» بعضها بعضاً.
 */
export function normalizeArabic(input: string): string {
  return input
    .normalize('NFC')
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .trim()
    .toLowerCase();
}

/**
 * يبحث في المدن بالاسم العربي أو الدولة أو الاسم اللاتيني.
 * البادئة تسبق التضمين في الترتيب، فمن كتب «مك» يجد مكة أوّلاً.
 */
export function searchCities(query: string, limit = 8): City[] {
  const q = normalizeArabic(query);
  if (!q) return [];

  const prefix: City[] = [];
  const contains: City[] = [];

  for (const city of CITIES) {
    const name = normalizeArabic(city.name);
    const country = normalizeArabic(city.country);
    const aliases = (city.aliases ?? []).map(normalizeArabic);
    const fields = [name, country, ...aliases];

    if (fields.some((f) => f.startsWith(q))) prefix.push(city);
    else if (fields.some((f) => f.includes(q))) contains.push(city);

    if (prefix.length >= limit) break;
  }

  return [...prefix, ...contains].slice(0, limit);
}
