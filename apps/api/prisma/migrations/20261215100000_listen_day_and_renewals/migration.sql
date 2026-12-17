-- CreateTable
CREATE TABLE `ListenDay` (
    `userId` VARCHAR(191) NOT NULL,
    `day` VARCHAR(191) NOT NULL,
    `seconds` INTEGER NOT NULL DEFAULT 0,

    INDEX `ListenDay_day_idx`(`day`),
    PRIMARY KEY (`userId`, `day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Renewal` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `kind` ENUM('SERVER', 'DOMAIN', 'SERVICE', 'OTHER') NOT NULL DEFAULT 'OTHER',
    `costMnt` INTEGER NULL,
    `periodMonths` INTEGER NULL,
    `dueAt` DATETIME(3) NOT NULL,
    `remindDaysBefore` INTEGER NOT NULL DEFAULT 14,
    `note` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Renewal_dueAt_idx`(`dueAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ListenDay` ADD CONSTRAINT `ListenDay_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
