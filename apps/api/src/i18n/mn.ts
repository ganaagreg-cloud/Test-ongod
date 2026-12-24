// All user-facing API text (error messages, emails) in Mongolian.

/** "2026-10-08 14:05:09" in Ulaanbaatar time. */
const ulaanbaatarTime = (iso: string) =>
  new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Ulaanbaatar' });

export const mn = {
  errors: {
    NOT_FOUND: 'Хайсан зүйл олдсонгүй.',
    VALIDATION_ERROR: 'Оруулсан мэдээлэл буруу байна.',
    UNAUTHORIZED: 'Нэвтрэх шаардлагатай.',
    FORBIDDEN: 'Энэ үйлдлийг хийх эрхгүй байна.',
    RATE_LIMITED: 'Хэт олон хүсэлт илгээлээ. Түр хүлээгээд дахин оролдоно уу.',
    BAD_REQUEST: 'Хүсэлт буруу байна.',
    SERVICE_UNAVAILABLE: 'Үйлчилгээ түр ажиллахгүй байна.',
    INTERNAL: 'Алдаа гарлаа. Дахин оролдоно уу.',
    INVALID_CREDENTIALS: 'Нэвтрэх нэр эсвэл нууц үг буруу байна.',
    EMAIL_TAKEN: 'Энэ имэйл хаяг бүртгэлтэй байна.',
    USERNAME_TAKEN: 'Энэ нэвтрэх нэр бүртгэлтэй байна.',
    CODE_INVALID: 'Код буруу байна.',
    CODE_EXPIRED: 'Кодын хугацаа дууссан байна. Шинэ код авна уу.',
    CODE_ATTEMPTS_EXCEEDED: 'Хэт олон удаа буруу оруулсан. Шинэ код авна уу.',
    RESEND_COOLDOWN: 'Шинэ код авахын өмнө түр хүлээнэ үү.',
    DEVICE_LIMIT: 'Нэвтэрсэн төхөөрөмжийн тоо дүүрсэн байна. Нэг төхөөрөмжийг хасна уу.',
    ACCOUNT_DISABLED: 'Таны бүртгэл түр хаагдсан байна.',
    LINK_REQUIRED:
      'Энэ имэйлээр бүртгэл үүссэн байна. Нууц үгээрээ нэвтэрсний дараа Google/Apple-ийг холбоно уу.',
    PROFILE_INCOMPLETE: 'Эхлээд профайлаа бүрэн бөглөнө үү.',
    SOCIAL_TOKEN_INVALID: 'Google/Apple нэвтрэлтийг баталгаажуулж чадсангүй. Дахин оролдоно уу.',
    SOCIAL_EMAIL_REQUIRED: 'Google/Apple-ээс имэйл хаяг ирсэнгүй.',
    IDENTITY_TAKEN: 'Энэ Google/Apple бүртгэл өөр эсвэл ижил хэрэглэгчид холбогдсон байна.',
    LAST_LOGIN_METHOD: 'Нууц үггүй бол сүүлчийн нэвтрэх аргыг салгах боломжгүй.',
    // No price, plan or payment hint: the apps must not show any (SPEC, DESIGN "No-access state").
    NO_ACCESS: 'Таны эрх идэвхгүй байна.',
    DEVICE_NOT_REGISTERED: 'Энэ төхөөрөмж бүртгэлгүй байна. Дахин нэвтэрнэ үү.',
    MEDIA_NOT_READY: 'Аудио бэлэн болоогүй байна.',
    EMAIL_NOT_VERIFIED: 'Эхлээд имэйл хаягаа баталгаажуулна уу.',
    OPEN_SUBSCRIPTION_EXISTS: 'Таны хүлээгдэж буй хүсэлт байна.',
    SUBSCRIPTION_STATE: 'Энэ хүсэлтийн төлөв өөрчлөгдсөн байна.',
    PLAN_NAME_TAKEN: 'Энэ нэртэй багц байна.',
    PLAN_IN_USE:
      'Энэ багцаар эрх авсан хүн байгаа тул хоногийг нь өөрчлөх боломжгүй. Шинэ багц нэмээд хуучныг нь идэвхгүй болгоно уу.',
    LAST_ACTIVE_PLAN: 'Сүүлчийн идэвхтэй багцыг идэвхгүй болгох боломжгүй.',
    PLAN_CHANGED: 'Багц зэрэг өөрчлөгдлөө. Хуудсаа шинэчилнэ үү.',
    GIFT_NOT_REDEEMABLE: 'Энэ код буруу, ашиглагдсан эсвэл хугацаа нь дууссан байна.',
    GIFT_LIMIT: 'Төлөөгүй бэлэг хэт олон байна. Эхлээд төлөх эсвэл хүлээнэ үү.',
    GIFT_STATE: 'Бэлгийн төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.',
    COMMENT_REJECTED: 'Сэтгэгдэлд холбоос эсвэл зөвшөөрөгдөөгүй үг байна.',
    COMMENT_FORBIDDEN: 'Та энэ сэтгэгдлийг бичих, өөрчлөх боломжгүй байна.',
    COMMENT_STATE: 'Сэтгэгдлийн төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.',
    SLUG_TAKEN: 'Энэ слаг өөр ангилалд ашиглагдаж байна.',
    PLAYLIST_SLUG_TAKEN: 'Энэ слаг өөр жагсаалтад ашиглагдаж байна.',
    PLAYLIST_FEATURED: 'Онцлох жагсаалтыг устгах эсвэл нэрийг нь өөрчлөх боломжгүй.',
    PLAYLIST_CONFLICT: 'Жагсаалт зэрэг өөрчлөгдлөө. Дахин оролдоно уу.',
    TAG_TAKEN: 'Энэ нэртэй шошго байна.',
    RENEWAL_ONE_TIME: 'Энэ төлбөр давтагддаггүй. Огноог гараар засна уу.',
    RENEWAL_CHANGED: 'Энэ мөрийг өөр хүн дөнгөж өөрчилсөн. Хуудсаа шинэчилнэ үү.',
    RENEWAL_AUTO_PAY: 'Энэ төлбөр автоматаар татагддаг тул огноо нь өөрөө шилжинэ.',
    SERIES_PART_TAKEN: 'Энэ дугаар цувралд аль хэдийн ашиглагдаж байна.',
    CATEGORY_NOT_EMPTY: 'Ангилалд анги байгаа тул устгах боломжгүй.',
    NOT_READY_TO_PUBLISH: 'Нийтлэхийн өмнө нүүр зураг болон аудио бэлэн байх ёстой.',
    EPISODE_STATE: 'Ангийн төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.',
    COVER_INVALID: 'Зөвхөн JPEG, PNG эсвэл WebP зураг оруулна уу.',
    COVER_TOO_LARGE: 'Зураг 10 MB-аас том байна.',
    SITE_TEXT_TOO_LONG: 'Текст хэт урт байна. Зарим хэсгийг богиносгоно уу.',
    ANNOUNCEMENT_ENDED: 'Дуусах хугацаа өнгөрсөн байна. Ирээдүйн өдөр сонгоно уу.',
    UPLOAD_REJECTED: 'Файлыг хүлээн авсангүй.',
  },

  /** Why a media file failed (shown to admins next to the Retry button). */
  media: {
    failUnreadable: 'Аудио файлыг уншиж чадсангүй. MP3, M4A, AAC эсвэл WAV файл оруулна уу.',
    failStorage: 'Хадгалах сервертэй холбогдож чадсангүй. Дахин оролдоно уу.',
    failMissingFile: 'Эх файл олдсонгүй. Дахин байршуулна уу.',
    unsupportedFile:
      'Зөвхөн аудио (MP3, M4A, AAC, WAV) эсвэл видео (MP4, MOV, M4V) файл оруулна уу.',
    failStreamNotConfigured: 'Видео серверийн тохиргоо хийгдээгүй байна. Админд хандана уу.',
    failVideoProcessing: 'Видеог боловсруулж чадсангүй. Файлаа шалгаад дахин оролдоно уу.',
    failVideoGone: 'Видео серверээс устсан байна. Дахин оролдоно уу.',
    failVideoTimeout: 'Видеог боловсруулахад хэт удлаа. Дахин оролдоно уу.',
    failLockTimeout: 'Файл илгээх хугацаа дууссан. Дахин оролдоно уу.',
    failJobGaveUp: 'Файлыг илгээж, боловсруулж чадсангүй. Дахин оролдоно уу.',
  },

  comments: { deletedUser: 'Устгагдсан хэрэглэгч' },

  push: {
    paymentApproved: {
      title: 'Эрх идэвхжлээ',
      body: (p: { endsAt: string }) => `Таны эрх ${p.endsAt} хүртэл хүчинтэй.`,
    },
    accessEnding: {
      title: 'Эрх дуусах гэж байна',
      body: (p: { endsAt: string }) => `Таны эрх ${p.endsAt}-нд дуусна.`,
    },
    newEpisode: { title: 'Шинэ анги' },
    newEpisodes: { body: (n: number) => `${n} шинэ анги нэмэгдлээ` },
  },

  /** Admin CSV export column titles. */
  csv: {
    columns: [
      'Огноо',
      'Лавлах код',
      'Нэвтрэх нэр',
      'Овог',
      'Нэр',
      'Имэйл',
      'Утас',
      'Багц',
      'Арга',
      'Дүн (₮)',
      'Төлөв',
      'Эрхийн эхлэл',
      'Эрхийн төгсгөл',
    ],
  },

  email: {
    signature: 'Хүндэтгэсэн,\nЗөв үү? Тав уу?',
    verifyEmail: {
      subject: 'Зөв үү? Тав уу? — имэйл баталгаажуулах код',
      body: (p: { firstName: string; code: string }) =>
        `Сайн байна уу, ${p.firstName}.\n\nТаны баталгаажуулах код: ${p.code}\n\nКод 10 минутын дотор хүчинтэй. Хэрэв та бүртгүүлээгүй бол энэ имэйлийг үл тоомсорлоно уу.`,
    },
    resetPassword: {
      subject: 'Зөв үү? Тав уу? — нууц үг сэргээх код',
      body: (p: { firstName: string; code: string }) =>
        `Сайн байна уу, ${p.firstName}.\n\nНууц үг сэргээх код: ${p.code}\n\nКод 10 минутын дотор хүчинтэй. Хэрэв та хүсэлт илгээгээгүй бол энэ имэйлийг үл тоомсорлоно уу.`,
    },
    changeEmail: {
      subject: 'Зөв үү? Тав уу? — шинэ имэйл баталгаажуулах',
      body: (p: { firstName: string; code: string }) =>
        `Сайн байна уу, ${p.firstName}.\n\nШинэ имэйл хаягаа баталгаажуулах код: ${p.code}\n\nКод 10 минутын дотор хүчинтэй.`,
    },
    paymentApproved: {
      subject: 'Зөв үү? Тав уу? — таны эрх идэвхжлээ',
      body: (p: { firstName: string; endsAt: string }) =>
        `Сайн байна уу, ${p.firstName}.\n\nТаны төлбөр баталгаажиж, эрх идэвхжлээ. Эрх ${p.endsAt} хүртэл хүчинтэй.`,
    },
    giftPurchased: {
      subject: 'Зөв үү? Тав уу? — таны бэлгийн код',
      body: (p: { firstName: string; code: string; planName: string; validUntil: string }) =>
        `Сайн байна уу, ${p.firstName}.\n\nБэлгийн төлбөр баталгаажлаа (${p.planName}). Бэлгийн код:\n\n${p.code}\n\nХүлээн авагч вэбсайтад бүртгүүлж эсвэл нэвтэрч, "Бэлгийн код ашиглах" хэсэгт энэ кодыг оруулна. Код ${p.validUntil} хүртэл хүчинтэй. Кодыг дараа нь сайтын "Миний бэлгүүд" хэсгээс ч харж болно.`,
    },
    giftIssued: {
      subject: 'Зөв үү? Тав уу? — админ бэлгийн код үүсгэлээ',
      body: (p: {
        firstName: string;
        adminName: string;
        note: string;
        planName: string;
        days: number;
        validUntil: string;
      }) =>
        `Сайн байна уу, ${p.firstName}.\n\n${p.adminName} үнэгүй бэлгийн код үүсгэлээ.\nХэнд: ${p.note}\nБагц: ${p.planName}, ${p.days} хоног\nКод ${p.validUntil} хүртэл хүчинтэй.\n\nКодыг админы "Бэлэг" хуудсанд харж, шаардлагатай бол хүчингүй болгож болно. Хэрэв энэ тань мэдэхгүй үйлдэл бол админы нууц үгийг даруй солино уу.`,
    },
    accessEnding: {
      subject: 'Зөв үү? Тав уу? — эрх дуусах гэж байна',
      body: (p: { firstName: string; endsAt: string }) =>
        `Сайн байна уу, ${p.firstName}.\n\nТаны эрх ${p.endsAt}-нд дуусна.`,
    },
    errorAlert: {
      subject: 'Зөв үү? Тав уу? — серверт алдаа гарлаа',
      body: (p: {
        kind: 'http' | 'job';
        summary: string;
        requestId?: string;
        occurredAt: string;
        throttleMinutes: number;
      }) =>
        [
          p.kind === 'http' ? 'Хүсэлт боловсруулахад алдаа гарлаа.' : 'Ажил (job) бүтэлгүйтлээ.',
          `Хэзээ: ${ulaanbaatarTime(p.occurredAt)} (Улаанбаатар)`,
          `Дэлгэрэнгүй:\n${p.summary}`,
          p.requestId
            ? `Request ID: ${p.requestId}\nЛог файлаас энэ ID-гаар хайж дэлгэрэнгүйг харна уу.`
            : 'Лог файлаас дэлгэрэнгүйг харна уу.',
          `Ижил алдааны дараагийн мэдэгдэл хамгийн багадаа ${p.throttleMinutes} минутын дараа ирнэ.`,
        ].join('\n\n'),
    },
  },
} as const;
