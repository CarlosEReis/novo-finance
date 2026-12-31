import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ResponseCategoria {
  code: string;
  name: string;
}

export interface ResponseLancamento {
  id: string;
  name: string;
  amount: string;
  type: string;
  categoryCode: string;
  categoryName: string;
  occurredOn: string;
  status: string;
  schedule?: string;
  amountKind?: string;
  accountId?: string;
  bank?: string;
  number?: string;
  paymentMethod?: string;
  cardId?: string;
  cardName?: string;
}

export interface RequestLancamento {
  name: string;
  amount: string;
  type: string;
  categoryCode: string;
  occurredOn: string;
  status: string;
  schedule?: string;
  amountKind?: string;
  installmentCount?: number;
  accountId?: string;
  paymentMethod?: string;
  cardId?: string;
}

export interface RequestStatusLancamento {
  status: string;
}

export interface ResponsePaginaLancamentos {
  content: ResponseLancamento[];
  page: number;
  size: number;
  totalElements: number;
}

@Service()
export class LancamentosApi {
  private readonly http = inject(HttpClient);
  private readonly origem = environment.origemApi;

  categorias(): Observable<ResponseCategoria[]> {
    return this.http.get<ResponseCategoria[]>(`${this.origem}/api/categories`);
  }

  listar(de: string, ate: string, pagina: number, nome = '', tamanho = 20): Observable<ResponsePaginaLancamentos> {
    let parametros = new HttpParams().set('from', de).set('to', ate).set('page', pagina).set('size', tamanho);
    if (nome) {
      parametros = parametros.set('name', nome);
    }
    return this.http.get<ResponsePaginaLancamentos>(`${this.origem}/api/transactions`, { params: parametros });
  }

  criar(requisicao: RequestLancamento): Observable<ResponseLancamento> {
    return this.http.post<ResponseLancamento>(`${this.origem}/api/transactions`, requisicao);
  }

  atualizar(id: string, requisicao: RequestLancamento): Observable<ResponseLancamento> {
    return this.http.put<ResponseLancamento>(`${this.origem}/api/transactions/${id}`, requisicao);
  }

  atualizarStatus(id: string, requisicao: RequestStatusLancamento): Observable<ResponseLancamento> {
    return this.http.put<ResponseLancamento>(`${this.origem}/api/transactions/${id}/payment-status`, requisicao);
  }

  excluir(id: string): Observable<void> {
    return this.http.delete<void>(`${this.origem}/api/transactions/${id}`);
  }
}
