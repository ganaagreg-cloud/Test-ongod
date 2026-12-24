-- CreateTable
CREATE TABLE `EpisodeScriptPart` (
    `episodeId` VARCHAR(191) NOT NULL,
    `position` INTEGER NOT NULL,
    `body` TEXT NOT NULL,

    PRIMARY KEY (`episodeId`, `position`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `EpisodeScriptPart` ADD CONSTRAINT `EpisodeScriptPart_episodeId_fkey` FOREIGN KEY (`episodeId`) REFERENCES `Episode`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
