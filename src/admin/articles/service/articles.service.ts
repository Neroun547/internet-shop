import { Injectable, InternalServerErrorException, NotFoundException } from "@nestjs/common";
import {CommonService} from "../../../common/common.service";
import * as Moment from "moment";
import {ArticlesServiceDb} from "../../../db/articles/articles.service";
import {resolve} from "path";
import {readFile, writeFile, unlink } from "fs/promises";
import { existsSync } from "fs";
import {SaveArticleDto} from "../dto/save-article.dto";
import { resolveArticlePath } from "../../../common/article-file";

@Injectable()
export class ArticlesService {
    constructor(private commonService: CommonService, private articlesServiceDb: ArticlesServiceDb) {}

    async saveArticle(content: string, authors: string, name: string, theme: string, userId: number) {
        const localMoment = Moment();
        localMoment.locale("uk");

        const date = localMoment.format('MMMM Do YYYY, hh:mm a');
        const filename = this.commonService.generateRandomHash(20);

        await writeFile(resolve("views/articles/articles/" + filename + ".html"), content);

        const saveArticle = {
            filename: filename + ".html",
            created_at: date,
            updated_at: "",
            authors: authors,
            name: name,
            theme: theme,
            user_id: userId
        };

        await this.articlesServiceDb.saveArticle(saveArticle);
    }

    // filename comes from the URL: resolveArticlePath rejects anything but an article file name.
    private getArticlePathOrThrow(filename: string): string {
        const path = resolveArticlePath(filename);

        if(!path) {
            throw new NotFoundException({ message: "Статтю не знайдено" });
        }
        return path;
    }

    async getArticleContentByFilename(filename: string) {
        const path = this.getArticlePathOrThrow(filename);
        const article = await this.articlesServiceDb.getArticleByFilename(filename);

        if(!article || !existsSync(path)) {
            throw new NotFoundException();
        }
        const content = (await readFile(path)).toString();

        return {
            content: content,
            article: article
        };
    }

    async updateArticleByFilename(filename: string, data: SaveArticleDto) {
        const path = this.getArticlePathOrThrow(filename);

        if(existsSync(path)) {
            await writeFile(path, data.content);
        } else {
            throw new NotFoundException({ message: "Статтю не знайдено" });
        }

        await this.articlesServiceDb.updateArticleByFilename(filename, {
            authors: data.authors,
            name: data.name,
            theme: data.theme
        });
    }

    async deleteArticleByFilename(filename: string) {
        const path = this.getArticlePathOrThrow(filename);

        if(!existsSync(path)) {
            throw new NotFoundException({ message: "Статтю не знайдено" });
        }
        try {
            await unlink(path);
        } catch {
            throw new InternalServerErrorException({ message: "Помилка видалення статті" });
        }
        await this.articlesServiceDb.deleteArticleByFilename(filename);
    }
}
