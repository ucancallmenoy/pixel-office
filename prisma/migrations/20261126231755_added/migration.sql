-- CreateTable
CREATE TABLE `Player` (
    `id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(16) NOT NULL,
    `skinTone` VARCHAR(7) NOT NULL,
    `hairStyle` TINYINT NOT NULL,
    `hairColor` VARCHAR(7) NOT NULL,
    `shirtColor` VARCHAR(7) NOT NULL,
    `pantsColor` VARCHAR(7) NOT NULL,
    `shoesColor` VARCHAR(7) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Player_username_key`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
