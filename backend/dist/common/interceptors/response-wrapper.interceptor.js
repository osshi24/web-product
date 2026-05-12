"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResponseWrapperInterceptor = void 0;
const common_1 = require("@nestjs/common");
const operators_1 = require("rxjs/operators");
function isPaginatedResult(val) {
    return (typeof val === 'object' &&
        val !== null &&
        'data' in val &&
        'total' in val &&
        Array.isArray(val.data));
}
let ResponseWrapperInterceptor = class ResponseWrapperInterceptor {
    intercept(context, next) {
        return next.handle().pipe((0, operators_1.map)((value) => {
            if (isPaginatedResult(value)) {
                const { data, total, page = 1, limit = 12 } = value;
                return { data, meta: { total, page, limit } };
            }
            return { data: value, meta: null };
        }));
    }
};
exports.ResponseWrapperInterceptor = ResponseWrapperInterceptor;
exports.ResponseWrapperInterceptor = ResponseWrapperInterceptor = __decorate([
    (0, common_1.Injectable)()
], ResponseWrapperInterceptor);
//# sourceMappingURL=response-wrapper.interceptor.js.map